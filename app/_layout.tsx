import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, View, type AppStateStatus } from 'react-native';

import { colores } from '@/src/tema';
import { inicializarBaseDeDatos } from '@/src/baseDatos/database';
import {
  detenerObservadorRed,
  iniciarObservadorRed,
  useTiendaRed,
} from '@/src/tiendas/redTienda';
import { useTiendaSesion } from '@/src/tiendas/sesionTienda';
import { useTiendaSincronizacion } from '@/src/tiendas/sincronizacionTienda';

export { ErrorBoundary } from 'expo-router';

/**
 * Layout raíz de la app. Gestiona la inicialización de la base de datos,
 * la hidratación de la sesión, el observador de red y la sincronización
 * automática al cambiar de estado de la app.
 */
export default function RootLayout() {
  const [listo, setListo] = useState(false);
  const hidratarSesion = useTiendaSesion((estado) => estado.hidratarSesion);
  const estadoSesion = useTiendaSesion((estado) => estado.estado);
  const cerrarSesion = useTiendaSesion((estado) => estado.cerrarSesion);

  useEffect(() => {
    let activo = true;

    (async () => {
      try {
        await inicializarBaseDeDatos();
      } finally {
        await hidratarSesion();
        if (activo) {
          setListo(true);
        }
      }
    })();

    return () => {
      activo = false;
    };
  }, [hidratarSesion]);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (estadoSesion !== 'autenticado') {
        return;
      }

      if (nextAppState === 'background') {
        // Al pasar la app a segundo plano se cierra la sesión para evitar
        // conflictos de "sesión activa en otro dispositivo".
        void cerrarSesion();
      }
    };

    const suscripcion = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      suscripcion.remove();
    };
  }, [estadoSesion, cerrarSesion]);

  useEffect(() => {
    const cancelar = iniciarObservadorRed();
    void useTiendaRed.getState().actualizarEstado();

    return () => {
      cancelar();
      detenerObservadorRed();
    };
  }, []);

  useEffect(() => {
    if (estadoSesion === 'autenticado') {
      void useTiendaSincronizacion.getState().actualizarPendientes();
    }
  }, [estadoSesion]);

  if (!listo) {
    return (
      <View style={estilos.cargando}>
        <ActivityIndicator size="large" color={colores.lime} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
    </>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.forest,
  },
});
