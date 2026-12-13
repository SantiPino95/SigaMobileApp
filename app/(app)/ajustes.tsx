import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import {
  Aviso,
  Boton,
  Encabezado,
  FilaDato,
  Pantalla,
  Tarjeta,
  TituloSeccion,
} from '@/src/componentes/interfaz';
import { URL_API_BASE } from '@/src/configuracion/conexion';
import { listarInformes } from '@/src/baseDatos/informesRepositorio';
import { listarTodasOperaciones } from '@/src/baseDatos/sincronizacionRepositorio';
import { useTiendaSesion } from '@/src/tiendas/sesionTienda';
import { useEstaConectado } from '@/src/tiendas/redTienda';
import { useTiendaSincronizacion } from '@/src/tiendas/sincronizacionTienda';
import { tipografia } from '@/src/tema';
import { borrarArchivo } from '@/src/utilidades/archivos';
import { obtenerEtiquetaRol } from '@/src/utilidades/roles';

export default function PantallaAjustes() {
  const router = useRouter();
  const usuario = useTiendaSesion((s) => s.usuario);
  const cerrarSesion = useTiendaSesion((s) => s.cerrarSesion);
  const pendientes = useTiendaSincronizacion((s) => s.pendientes);
  const sincronizando = useTiendaSincronizacion((s) => s.sincronizando);
  const online = useEstaConectado();
  const sincronizar = useTiendaSincronizacion((s) => s.sincronizar);
  const ultimoResultado = useTiendaSincronizacion((s) => s.ultimoResultado);
  const [liberando, setLiberando] = useState(false);
  const [diag, setDiag] = useState<
    {
      clave: string;
      estado: string;
      intentos: number;
      proximoIntento: string | null;
      ultimoError: string | null;
    }[]
  >([]);

  useEffect(() => {
    let activo = true;
    void listarTodasOperaciones()
      .then((operaciones) => {
        if (activo) {
          setDiag(
            operaciones.map((item) => ({
              clave: item.claveIdempotencia,
              estado: item.estado,
              intentos: item.intentos,
              proximoIntento: item.proximoIntento,
              ultimoError: item.ultimoError,
            })),
          );
        }
      })
      .catch(() => {
        if (activo) setDiag([]);
      });
    return () => {
      activo = false;
    };
  }, [pendientes, ultimoResultado]);

  function confirmarCierre() {
    const aviso = pendientes > 0
      ? `Tenés ${pendientes} informe(s) sin sincronizar. Los datos se conservan en el teléfono y se enviarán al volver a iniciar sesión con la misma cuenta. ¿Cerrar sesión?`
      : '¿Cerrar sesión de SIGA?';

    Alert.alert('Cerrar sesión', aviso, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar sesión',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            await cerrarSesion();
            router.replace('/login');
          })();
        },
      },
    ]);
  }

  /**
   * Elimina las copias locales de fotos ya sincronizadas para liberar espacio
   * en el dispositivo. Solo afecta a informes con estado SINCRONIZADO.
   */
  async function liberarEspacio() {
    if (!usuario) {
      return;
    }

    setLiberando(true);
    try {
      const informes = await listarInformes(usuario.id);
      for (const informe of informes) {
        if (informe.estadoSync !== 'SINCRONIZADO') {
          continue;
        }

        for (const foto of informe.fotos) {
          if (foto.estadoSync === 'SINCRONIZADO') {
            borrarArchivo(foto.uriLocal);
          }
        }
      }
      Alert.alert(
        'Espacio liberado',
        'Se borraron las copias locales de las fotos ya sincronizadas.',
      );
    } finally {
      setLiberando(false);
    }
  }

  return (
    <Pantalla>
      <Encabezado titulo="Ajustes" subtitulo="Tu cuenta y la sincronización" />

      <TituloSeccion>Mi cuenta</TituloSeccion>
      <Tarjeta>
        <FilaDato etiqueta="Nombre" valor={usuario?.nombre ?? '—'} />
        <FilaDato etiqueta="Email" valor={usuario?.email ?? '—'} />
        <FilaDato etiqueta="Rol" valor={obtenerEtiquetaRol(usuario?.rol)} />
        <FilaDato
          etiqueta="Empresa"
          valor={usuario?.empresaNombre ?? '—'}
        />
        <FilaDato
          etiqueta="Alcance"
          valor={usuario?.etiquetaAlcance || 'Sin establecimientos asignados'}
        />
      </Tarjeta>

      <TituloSeccion>Sincronización</TituloSeccion>
      <Tarjeta>
        <FilaDato
          etiqueta="Pendientes"
          valor={pendientes > 0 ? `${pendientes} informe(s)` : 'Ninguno'}
        />
        <Aviso tipo={online ? 'info' : 'advertencia'}>
          {online
            ? 'La app sincroniza al abrir y al volver al primer plano. Podés forzar el envío con el botón.'
            : 'Sin conexión. Los informes se guardan en el teléfono.'}
        </Aviso>
        {ultimoResultado ? (
          <Aviso tipo="info">{ultimoResultado}</Aviso>
        ) : null}
        <Boton
          variante="secundario"
          onPress={() => sincronizar('manual')}
          deshabilitado={!online || sincronizando}
        >
          {sincronizando ? 'Sincronizando…' : 'Sincronizar ahora'}
        </Boton>
        <Boton
          variante="fantasma"
          onPress={() => void liberarEspacio()}
          deshabilitado={liberando}
        >
          {liberando ? 'Liberando…' : 'Liberar espacio'}
        </Boton>
      </Tarjeta>

      <TituloSeccion>Sesión</TituloSeccion>
      <Boton variante="peligro" onPress={confirmarCierre}>
        Cerrar sesión
      </Boton>

      {__DEV__ ? (
        <Tarjeta estilo={styles.desarrollo}>
          <Text style={tipografia.label}>DESARROLLO</Text>
          <FilaDato etiqueta="API" valor={URL_API_BASE} />
          {diag.map((item) => (
            <FilaDato
              key={item.clave}
              etiqueta={`Cola ${item.estado}`}
              valor={`intentos=${item.intentos} · próximo=${item.proximoIntento ?? '–'} · error=${item.ultimoError ?? '–'}`}
            />
          ))}
        </Tarjeta>
      ) : null}

      <Text style={styles.version}>SIGA Campo · versión 0.1.0</Text>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  desarrollo: { marginTop: 32 },
  version: {
    color: '#62716b',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 24,
  },
});
