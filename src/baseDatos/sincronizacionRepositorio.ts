import { obtenerBaseDeDatos } from '@/src/baseDatos/database';
import type { ColaSyncItem } from '@/src/tipos/dominio';
import type { EstadoSync } from '@/src/tipos/api';

interface FilaCola {
  clave_idempotencia: string;
  entidad: string;
  accion: string;
  entidad_id: string;
  version: number | null;
  payload: string;
  estado: string;
  intentos: number;
  ultimo_error: string | null;
  proximo_intento: string | null;
  server_id: string | null;
  creado_en: string;
  actualizado_en: string;
}

function mapearFilaCola(fila: FilaCola): ColaSyncItem {
  return {
    claveIdempotencia: fila.clave_idempotencia,
    entidad: fila.entidad,
    accion: fila.accion,
    entidadId: fila.entidad_id,
    version: fila.version,
    payload: fila.payload,
    estado: fila.estado as EstadoSync,
    intentos: fila.intentos,
    ultimoError: fila.ultimo_error,
    proximoIntento: fila.proximo_intento,
    serverId: fila.server_id,
    creadoEn: fila.creado_en,
    actualizadoEn: fila.actualizado_en,
  };
}

/**
 * Lista las operaciones de la cola de sincronización que están listas para procesarse.
 * Incluye operaciones PENDIENTE y SINCRONIZANDO cuyo próximo intento ya llegó o no tiene programación.
 * @returns Arreglo de operaciones pendientes ordenadas por fecha de creación.
 */
export async function listarOperacionesPendientes(): Promise<ColaSyncItem[]> {
  const ahora = new Date().toISOString();
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaCola>(
    `SELECT * FROM sync_cola
     WHERE estado IN ('PENDIENTE', 'SINCRONIZANDO')
       AND (proximo_intento IS NULL OR proximo_intento <= ?)
     ORDER BY datetime(creado_en) ASC`,
    ahora,
  );

  return filas.map(mapearFilaCola);
}

/**
 * Limpia el campo proximo_intento de las operaciones pendientes, permitiendo que
 * un reintento manual ignore el tiempo de espera (backoff) acumulado.
 */
export async function liberarReintentos(): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    "UPDATE sync_cola SET proximo_intento = NULL WHERE estado IN ('PENDIENTE', 'SINCRONIZANDO')",
  );
}

/**
 * Lista todas las operaciones de la cola de sincronización, ordenadas de más reciente a más antigua.
 * @returns Arreglo de todas las operaciones.
 */
export async function listarTodasOperaciones(): Promise<ColaSyncItem[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaCola>(
    'SELECT * FROM sync_cola ORDER BY datetime(creado_en) DESC',
  );
  return filas.map(mapearFilaCola);
}

/**
 * Cuenta cuántas operaciones están pendientes, con error o sincronizando.
 * @returns Número total de operaciones pendientes.
 */
export async function contarPendientes(): Promise<number> {
  const fila = await obtenerBaseDeDatos().getFirstAsync<{ total: number }>(
    "SELECT COUNT(*) AS total FROM sync_cola WHERE estado IN ('PENDIENTE', 'ERROR', 'SINCRONIZANDO')",
  );
  return fila?.total ?? 0;
}

/**
 * Marca una operación como "sincronizando" para evitar que sea procesada dos veces al mismo tiempo.
 * @param claveIdempotencia - Clave de idempotencia de la operación.
 */
export async function marcarOperacionSincronizando(
  claveIdempotencia: string,
): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    `UPDATE sync_cola SET estado = 'SINCRONIZANDO', actualizado_en = ?
     WHERE clave_idempotencia = ?`,
    new Date().toISOString(),
    claveIdempotencia,
  );
}

/**
 * Finaliza una operación de sincronización actualizando su estado, ID de servidor, error y fecha.
 * @param params.claveIdempotencia - Clave de idempotencia.
 * @param params.estado - Nuevo estado (SINCRONIZADO, ERROR, CONFLICTO, etc.).
 * @param params.servidorId - ID asignado por el servidor (opcional).
 * @param params.error - Mensaje de error si falló (opcional).
 */
export async function finalizarOperacion(params: {
  claveIdempotencia: string;
  estado: EstadoSync;
  servidorId?: string | null;
  error?: string | null;
}): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    `UPDATE sync_cola SET
       estado = ?,
       server_id = COALESCE(?, server_id),
       ultimo_error = ?,
       proximo_intento = ?,
       actualizado_en = ?
     WHERE clave_idempotencia = ?`,
    params.estado,
    params.servidorId ?? null,
    params.error ?? null,
    null,
    new Date().toISOString(),
    params.claveIdempotencia,
  );
}

/**
 * Reprograma una operación fallida para reintentarla más tarde.
 * Incrementa el contador de intentos y establece la fecha del próximo intento.
 * @param params.claveIdempotencia - Clave de idempotencia.
 * @param params.error - Mensaje de error del intento fallido.
 * @param params.proximoIntento - Fecha y hora del próximo intento.
 */
export async function reprogramarOperacion(params: {
  claveIdempotencia: string;
  error: string;
  proximoIntento: string;
}): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    `UPDATE sync_cola SET
       estado = 'PENDIENTE',
       intentos = intentos + 1,
       ultimo_error = ?,
       proximo_intento = ?,
       actualizado_en = ?
     WHERE clave_idempotencia = ?`,
    params.error,
    params.proximoIntento,
    new Date().toISOString(),
    params.claveIdempotencia,
  );
}

/**
 * Marca como ERROR todas las operaciones pendientes o sincronizando cuando la sesión
 * ha vencido, para que el usuario sepa que debe iniciar sesión nuevamente.
 */
export async function marcarColaComoVencida(): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    "UPDATE sync_cola SET estado = 'ERROR', ultimo_error = 'La sesión venció. Iniciá sesión para sincronizar.', proximo_intento = NULL, actualizado_en = ? WHERE estado IN ('PENDIENTE', 'SINCRONIZANDO')",
    new Date().toISOString(),
  );
}

/**
 * Reactiva las operaciones que quedaron en ERROR por sesión vencida, luego de que el
 * usuario inicie sesión nuevamente, para que se reintentuen en el próximo ciclo.
 */
export async function reactivarColaTrasSesion(): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    `UPDATE sync_cola SET estado = 'PENDIENTE', proximo_intento = NULL,
       ultimo_error = NULL, actualizado_en = ?
     WHERE estado = 'ERROR' AND ultimo_error LIKE 'La sesión venció%'`,
    new Date().toISOString(),
  );
}

