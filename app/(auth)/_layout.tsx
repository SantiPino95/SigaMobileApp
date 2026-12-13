import { Redirect, Stack } from 'expo-router';

import { useTiendaSesion } from '@/src/tiendas/sesionTienda';

/**
 * Layout del grupo de rutas de autenticación.
 * Si el usuario ya está autenticado, lo redirige al inicio (app).
 * De lo contrario, muestra las pantallas de login sin encabezado.
 */
export default function AutenticacionLayout() {
  const estado = useTiendaSesion((s) => s.estado);

  if (estado === 'autenticado') {
    return <Redirect href="/" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
