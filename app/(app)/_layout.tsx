import { Redirect, Stack } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { descargarCatalogos, esNecesarioInicio } from '@/src/servicios/inicio';
import { useTiendaSesion } from '@/src/tiendas/sesionTienda';
import { useTiendaRed } from '@/src/tiendas/redTienda';
import { useTiendaSincronizacion } from '@/src/tiendas/sincronizacionTienda';

/**
 * Intenta sincronizar con ApiSiga si el usuario está autenticado y hay conexión.
 * Se usa al abrir la app y al volver al primer plano.
 * @param motivo - Motivo de la sincronización ('apertura' o 'primer-plano').
 */
function sincronizarSiCorresponde(motivo: string): void {
  const auth = useTiendaSesion.getState();
  if (auth.estado !== 'autenticado' || !auth.token) {
    return;
  }

  const red = useTiendaRed.getState();
  if (!red.conectado || red.internetAlcanzable === false) {
    return;
  }

  void useTiendaSincronizacion.getState().sincronizar(motivo);
}

/**
 * Layout del grupo de rutas de la aplicación (después de autenticarse).
 * Gestiona la descarga de catálogos al iniciar, la sincronización al abrir
 * y al volver al primer plano, y define las rutas de informes y ajustes.
 */
export default function LayoutAplicacion() {
  const estado = useTiendaSesion((s) => s.estado);
  const token = useTiendaSesion((s) => s.token);
  const usuario = useTiendaSesion((s) => s.usuario);

  useEffect(() => {
    if (estado !== 'autenticado' || !token || !usuario) {
      return;
    }

    const red = useTiendaRed.getState();
    if (red.conectado && red.internetAlcanzable !== false) {
      void (async () => {
        try {
          if (await esNecesarioInicio(usuario.id)) {
            await descargarCatalogos(token, usuario);
          }
        } catch {
          // Si falla la descarga se sigue con los catálogos guardados.
        }

        sincronizarSiCorresponde('apertura');
      })();
    } else {
      void useTiendaSincronizacion.getState().actualizarPendientes();
    }
  }, [estado, token, usuario]);

  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (siguiente) => {
      if (siguiente === 'active') {
        void useTiendaRed.getState().actualizarEstado().then(() => {
          sincronizarSiCorresponde('primer-plano');
        });
      }
    });

    return () => suscripcion.remove();
  }, []);

  if (estado !== 'autenticado') {
    return <Redirect href="/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="informes/index" />
      <Stack.Screen name="informes/nuevo" />
      <Stack.Screen name="informes/[id]" />
      <Stack.Screen name="ajustes" />
    </Stack>
  );
}
