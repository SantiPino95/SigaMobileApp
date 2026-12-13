import { Platform } from 'react-native';

/**
 * Devuelve la URL base de ApiSiga según la plataforma.
 * - En emulador Android usa 10.0.2.2 (apunta a la máquina host).
 * - En otros casos usa localhost.
 */
function urlBasePredeterminada(): string {
  if (Platform.OS === 'android') {
    // Emulador Android: 10.0.2.2 apunta a la máquina host donde corre ApiSiga.
    return 'http://10.0.2.2:5100/';
  }

  return 'http://localhost:5100/';
}

/**
 * Asegura que la URL termine con barra diagonal.
 */
function normalizarUrl(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

/**
 * URL base de ApiSiga. Se puede sobrescribir con la variable de entorno
 * EXPO_PUBLIC_API_URL.
 */
export const URL_API_BASE = normalizarUrl(
  process.env.EXPO_PUBLIC_API_URL ?? urlBasePredeterminada(),
);

/**
 * Tiempo máximo de espera (en milisegundos) para una petición a la API.
 * Valor por defecto: 20 segundos.
 */
export const TIEMPO_ESPERA_API_MS = Number(
  process.env.EXPO_PUBLIC_API_TIMEOUT_MS ?? 20000,
);

/**
 * Modo de sincronización con la API:
 * - 'direct': envía cada informe individualmente al crearlo.
 * - 'batch': acumula operaciones y las envía en lote por /api/v1/sincronizacion.
 */
export const MODO_SINCRONIZACION = (process.env.EXPO_PUBLIC_SYNC_MODE ?? 'batch') as
  | 'direct'
  | 'batch';
