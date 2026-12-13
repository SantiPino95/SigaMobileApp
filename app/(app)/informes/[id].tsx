import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import {
  Aviso,
  BadgeSincronizacion,
  Boton,
  Encabezado,
  FilaDato,
  Pantalla,
  Tarjeta,
  TituloSeccion,
} from '@/src/componentes/interfaz';
import { obtenerInforme } from '@/src/baseDatos/informesRepositorio';
import { reintentarInforme } from '@/src/sincronizacion/motorSincronizacion';
import { useEstaConectado } from '@/src/tiendas/redTienda';
import { useTiendaSincronizacion } from '@/src/tiendas/sincronizacionTienda';
import { colores, bordes, espaciado, tipografia } from '@/src/tema';
import type { InformeLocal } from '@/src/tipos/dominio';
import {
  formatoCoordenadas,
  formatoFechaHora,
  formatoBytes,
} from '@/src/utilidades/formato';

export default function PantallaDetalleInforme() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const online = useEstaConectado();
  const sincronizando = useTiendaSincronizacion((s) => s.sincronizando);
  const [informe, setInforme] = useState<InformeLocal | null>(null);
  const [reintentando, setReintentando] = useState(false);

  /**
   * Carga el informe por su ID desde SQLite.
   */
  const cargar = useCallback(async () => {
    if (!id) {
      return;
    }

    try {
      setInforme(await obtenerInforme(id));
    } catch {
      setInforme(null);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  /**
   * Marca el informe como pendiente para reintento y dispara la sincronización.
   */
  async function reintentarEnvio() {
    if (!id) {
      return;
    }

    setReintentando(true);
    try {
      await reintentarInforme(id);
      await useTiendaSincronizacion.getState().sincronizar('reintento');
      await cargar();
    } finally {
      setReintentando(false);
    }
  }

  if (!informe) {
    return (
      <Pantalla>
        <Encabezado titulo="Informe" />
        <Tarjeta>
          <Text style={tipografia.bodyMuted}>
            No se encontró el informe en este dispositivo.
          </Text>
        </Tarjeta>
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <Encabezado
        titulo={informe.tipoEventoNombre}
        subtitulo={`${informe.potreroNombre} · ${formatoFechaHora(informe.fecha)}`}
      />

      <Tarjeta>
        <View style={styles.estadoFila}>
          <Text style={tipografia.label}>ESTADO</Text>
          <BadgeSincronizacion estado={informe.estadoSync} />
        </View>

        {informe.estadoSync === 'SINCRONIZADO' ? (
          <Aviso tipo="ok">Ya está en SIGA. Lo podés ver desde la web.</Aviso>
        ) : null}

        {informe.estadoSync === 'PENDIENTE' ? (
          <>
            <Aviso tipo="advertencia">
              Guardado en el teléfono. Esperando conexión para enviarse.
            </Aviso>
            {informe.error ? (
              <Aviso tipo="error">{informe.error}</Aviso>
            ) : null}
            <Boton
              variante="secundario"
              onPress={reintentarEnvio}
              deshabilitado={!online || sincronizando || reintentando}
              cargando={reintentando}
            >
              Reintentar envío
            </Boton>
          </>
        ) : null}

        {informe.estadoSync === 'ERROR' || informe.estadoSync === 'CONFLICTO' ? (
          <>
            <Aviso tipo="error">
              {informe.error ?? 'No se pudo sincronizar el informe.'}
            </Aviso>
            <Boton
              variante="secundario"
              onPress={reintentarEnvio}
              deshabilitado={!online || sincronizando || reintentando}
              cargando={reintentando}
            >
              Reintentar envío
            </Boton>
          </>
        ) : null}

        {!online && informe.estadoSync !== 'SINCRONIZADO' ? (
          <Text style={styles.nota}>Sin conexión. Reintentá al recuperar la red.</Text>
        ) : null}
      </Tarjeta>

      <TituloSeccion>Datos del informe</TituloSeccion>
      <Tarjeta>
        <FilaDato etiqueta="Campaña / potrero" valor={informe.potreroNombre} />
        <FilaDato etiqueta="Tipo" valor={informe.tipoEventoNombre} />
        <FilaDato etiqueta="Fecha" valor={formatoFechaHora(informe.fecha)} />
        <FilaDato
          etiqueta="Descripción"
          valor={informe.descripcion || 'Sin descripción'}
        />
        <FilaDato
          etiqueta="Ubicación"
          valor={formatoCoordenadas(informe.latitud, informe.longitud)}
        />
        <FilaDato
          etiqueta="Fotos"
          valor={`${informe.fotos.length} capturada(s)`}
        />
      </Tarjeta>

      {informe.fotos.length > 0 ? (
        <>
          <TituloSeccion>Fotos</TituloSeccion>
          <View style={styles.galeria}>
            {informe.fotos.map((foto) => (
              <View key={foto.id} style={styles.fotoContenedor}>
                <Image source={{ uri: foto.uriLocal }} style={styles.foto} />
                <Text style={styles.fotoEstado}>
                  {foto.estadoSync === 'SINCRONIZADO' ? '✓ Enviada' : 'Pendiente'}
                </Text>
                {foto.tamano ? (
                  <Text style={styles.fotoTamano}>{formatoBytes(foto.tamano)}</Text>
                ) : null}
              </View>
            ))}
          </View>
        </>
      ) : null}

      <Boton
        variante="fantasma"
        onPress={() => router.back()}
        estilo={styles.volver}
      >
        Volver a mis informes
      </Boton>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  estadoFila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: espaciado.md,
  },
  nota: { color: colores.muted, fontSize: 13, marginTop: espaciado.sm },
  galeria: { flexDirection: 'row', flexWrap: 'wrap', gap: espaciado.sm },
  fotoContenedor: {
    width: '48%',
    backgroundColor: colores.paper,
    borderWidth: 1,
    borderColor: colores.line,
    borderRadius: bordes.md,
    overflow: 'hidden',
  },
  foto: { width: '100%', height: 150 },
  fotoEstado: {
    color: colores.forest,
    fontWeight: '700',
    fontSize: 12,
    padding: espaciado.sm,
  },
  fotoTamano: {
    color: colores.muted,
    fontSize: 11,
    paddingHorizontal: espaciado.sm,
    paddingBottom: espaciado.sm,
  },
  volver: { marginTop: espaciado.xl },
});
