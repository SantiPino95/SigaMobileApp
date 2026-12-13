import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Aviso,
  BadgeSincronizacion,
  Boton,
  Encabezado,
  Pantalla,
  Tarjeta,
  TituloSeccion,
} from '@/src/componentes/interfaz';
import { listarInformes } from '@/src/baseDatos/informesRepositorio';
import { useTiendaSesion } from '@/src/tiendas/sesionTienda';
import { useEstaConectado, useTiendaRed } from '@/src/tiendas/redTienda';
import { useTiendaSincronizacion } from '@/src/tiendas/sincronizacionTienda';
import { colores, espaciado, tipografia } from '@/src/tema';
import type { InformeLocal } from '@/src/tipos/dominio';
import { obtenerEtiquetaRol, puedeRegistrarEvento } from '@/src/utilidades/roles';
import { formatoFechaHora } from '@/src/utilidades/formato';

export default function PantallaInicio() {
  const router = useRouter();
  const usuario = useTiendaSesion((s) => s.usuario);
  const cerrarSesion = useTiendaSesion((s) => s.cerrarSesion);
  const online = useEstaConectado();
  const red = useTiendaRed((s) => s.conectado);
  const pendientes = useTiendaSincronizacion((s) => s.pendientes);
  const sincronizando = useTiendaSincronizacion((s) => s.sincronizando);
  const ultimoResultado = useTiendaSincronizacion((s) => s.ultimoResultado);
  const requiereReautenticacion = useTiendaSincronizacion(
    (s) => s.requiereReautenticacion,
  );
  const sincronizar = useTiendaSincronizacion((s) => s.sincronizar);
  const [informes, setInformes] = useState<InformeLocal[]>([]);

  /**
   * Carga la lista de informes del usuario desde SQLite.
   */
  const cargar = useCallback(async () => {
    if (!usuario) {
      return;
    }

    try {
      setInformes(await listarInformes(usuario.id));
    } catch {
      setInformes([]);
    }
  }, [usuario]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
      void useTiendaSincronizacion.getState().actualizarPendientes();
    }, [cargar]),
  );

  const primerNombre = usuario?.nombre.split(' ')[0] ?? 'Operario';
  const rol = obtenerEtiquetaRol(usuario?.rol);
  const informesPendientes = informes.filter(
    (informe) => informe.estadoSync !== 'SINCRONIZADO',
  ).length;

  return (
    <Pantalla>
      <Encabezado
        titulo={`Hola, ${primerNombre}`}
        subtitulo={`${rol}${usuario?.etiquetaAlcance ? ` · ${usuario.etiquetaAlcance}` : ''}`}
        accion={
          <Pressable
            onPress={() => router.push('/ajustes')}
            style={({ pressed }) => [styles.ajusteBoton, pressed && styles.presionado]}
          >
            <Text style={styles.ajusteTexto}>Ajustes</Text>
          </Pressable>
        }
      />

      {!red || !online ? (
        <Aviso tipo="advertencia">
          Sin conexión. Podés seguir registrando informes y enviarlos desde
          Ajustes o el detalle de cada informe.
        </Aviso>
      ) : null}

      {requiereReautenticacion ? (
        <Aviso tipo="error">
          La sesión venció. Cerrá sesión e iniciá de nuevo para sincronizar.
        </Aviso>
      ) : null}

      {ultimoResultado ? (
        <Aviso tipo="info">{ultimoResultado}</Aviso>
      ) : null}

      {puedeRegistrarEvento(usuario?.rol) ? (
        <Tarjeta estilo={styles.ctaTarjeta}>
          <Text style={styles.ctaTitulo}>¿Qué viste en el campo?</Text>
          <Text style={styles.ctaTexto}>
            Cargá un informe con fotos y ubicación. Funciona sin internet.
          </Text>
          <Boton
            onPress={() => router.push('/informes/nuevo')}
            estilo={styles.ctaBoton}
            textoEstilo={{ color: colores.forestDeep }}
          >
            Nuevo informe
          </Boton>
        </Tarjeta>
      ) : (
        <Tarjeta estilo={styles.ctaTarjeta}>
          <Text style={styles.ctaTitulo}>Tus informes</Text>
          <Text style={styles.ctaTexto}>
            Podés consultar los informes registrados por el equipo.
          </Text>
          <Boton
            variante="secundario"
            onPress={() => router.push('/informes')}
            estilo={styles.ctaBoton}
          >
            Ver informes
          </Boton>
        </Tarjeta>
      )}

      <TituloSeccion
        accion={
          <Pressable onPress={() => router.push('/informes')}>
            <Text style={styles.verTodos}>Ver todos</Text>
          </Pressable>
        }
      >
        Sincronización
      </TituloSeccion>

      <Tarjeta>
        <View style={styles.filaSync}>
          <View style={styles.syncIcono}>
            <Text style={styles.syncIconoTexto}>⇅</Text>
          </View>
          <View style={styles.syncTexto}>
            <Text style={styles.syncTitulo}>
              {pendientes > 0
                ? `${pendientes} informe(s) por enviar`
                : 'Todo al día'}
            </Text>
            <Text style={tipografia.bodyMuted}>
              {sincronizando
                ? 'Sincronizando…'
                : pendientes > 0
                  ? 'Los datos están guardados en el teléfono.'
                  : 'No hay cambios pendientes.'}
            </Text>
          </View>
        </View>
        <Boton
          variante="secundario"
          onPress={() => sincronizar('manual')}
          deshabilitado={sincronizando || !online}
        >
          {sincronizando ? 'Sincronizando…' : 'Sincronizar ahora'}
        </Boton>
      </Tarjeta>

      <TituloSeccion>Últimos informes</TituloSeccion>

      {informes.length === 0 ? (
        <Tarjeta>
          <Text style={tipografia.bodyMuted}>
            Todavía no registraste informes. Cuando lo hagas, aparecen acá con
            su estado de sincronización.
          </Text>
        </Tarjeta>
      ) : (
        informes.slice(0, 3).map((informe) => (
          <Tarjeta
            key={informe.id}
            onPress={() => router.push(`/informes/${informe.id}`)}
          >
            <View style={styles.filaInforme}>
              <View style={styles.informeTexto}>
                <Text style={styles.informeTitulo}>
                  {informe.tipoEventoNombre}
                </Text>
                <Text style={tipografia.bodyMuted}>
                  {informe.potreroNombre} · {formatoFechaHora(informe.fecha)}
                </Text>
              </View>
              <BadgeSincronizacion estado={informe.estadoSync} />
            </View>
          </Tarjeta>
        ))
      )}

      {informesPendientes > 0 ? (
        <Text style={styles.nota}>
          {informesPendientes} informe(s) esperando conexión.
        </Text>
      ) : null}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  ajusteBoton: {
    paddingHorizontal: espaciado.md,
    paddingVertical: espaciado.sm,
    borderRadius: espaciado.sm,
    backgroundColor: colores.paper,
    borderWidth: 1,
    borderColor: colores.line,
  },
  ajusteTexto: { color: colores.forest, fontWeight: '700', fontSize: 13 },
  presionado: { opacity: 0.6 },
  ctaTarjeta: {
    backgroundColor: colores.forest,
    borderColor: colores.forestDeep,
    marginBottom: espaciado.sm,
  },
  ctaTitulo: {
    color: colores.cream,
    fontFamily: 'serif',
    fontSize: 21,
    fontWeight: '700',
  },
  ctaTexto: {
    color: '#d8e6dc',
    fontSize: 14,
    lineHeight: 21,
    marginTop: espaciado.sm,
  },
  ctaBoton: { marginTop: espaciado.lg, backgroundColor: colores.lime },
  verTodos: { color: colores.forest, fontWeight: '700', fontSize: 14 },
  filaSync: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaciado.md,
    marginBottom: espaciado.lg,
  },
  syncIcono: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colores.leafSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncIconoTexto: { color: colores.forest, fontSize: 22, fontWeight: '700' },
  syncTexto: { flex: 1 },
  syncTitulo: { fontSize: 16, fontWeight: '700', color: colores.ink },
  filaInforme: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: espaciado.md,
  },
  informeTexto: { flex: 1 },
  informeTitulo: { fontSize: 16, fontWeight: '700', color: colores.ink },
  nota: {
    color: colores.muted,
    fontSize: 13,
    marginTop: espaciado.md,
    textAlign: 'center',
  },
});

