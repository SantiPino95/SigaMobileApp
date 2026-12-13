import { obtenerBaseDeDatos } from '@/src/baseDatos/database';
import type {
  EstadoSync,
  NuevaFotoInput,
  NuevoInformeInput,
} from '@/src/tipos/dominio';
import type {
  FotoLocal,
  InformeLocal,
} from '@/src/tipos/dominio';
import type { CrearEventoPayload } from '@/src/tipos/api';

interface FilaInforme {
  id: string;
  server_id: string | null;
  usuario_id: string;
  empresa_id: string | null;
  campana_potrero_id: string;
  potrero_nombre: string;
  tipo_evento_id: string;
  tipo_evento_nombre: string;
  fecha: string;
  descripcion: string | null;
  ubicacion: string | null;
  latitud: number | null;
  longitud: number | null;
  estado_sync: string;
  error: string | null;
  version_servidor: number | null;
  fotos_total: number;
  fotos_sincronizadas: number;
  creado_en: string;
  actualizado_en: string;
}

interface FilaFoto {
  id: string;
  informe_id: string;
  uri_local: string;
  mime: string;
  tamano: number | null;
  hash: string | null;
  fecha_captura: string;
  latitud: number | null;
  longitud: number | null;
  estado_sync: string;
  server_id: string | null;
  error: string | null;
  creado_en: string;
}

/** Clave de idempotencia usada para las operaciones de evento en la cola de sincronización. */
export const CLAVE_EVENTO = 'evento';

/**
 * Mapea una fila de la tabla local_informes a la interfaz InformeLocal.
 * @param fila - Fila de la base de datos.
 * @returns Objeto InformeLocal con campos en camelCase.
 */
function mapearFilaInforme(fila: FilaInforme): InformeLocal {
  return {
    id: fila.id,
    serverId: fila.server_id,
    usuarioId: fila.usuario_id,
    empresaId: fila.empresa_id,
    campanaPotreroId: fila.campana_potrero_id,
    potreroNombre: fila.potrero_nombre,
    tipoEventoId: fila.tipo_evento_id,
    tipoEventoNombre: fila.tipo_evento_nombre,
    fecha: fila.fecha,
    descripcion: fila.descripcion,
    ubicacion: fila.ubicacion,
    latitud: fila.latitud,
    longitud: fila.longitud,
    estadoSync: fila.estado_sync as EstadoSync,
    error: fila.error,
    versionServidor: fila.version_servidor,
    creadoEn: fila.creado_en,
    actualizadoEn: fila.actualizado_en,
    fotos: [],
    fotosPendientes: Math.max(
      0,
      fila.fotos_total - fila.fotos_sincronizadas,
    ),
  };
}

/**
 * Mapea una fila de la tabla local_fotos a la interfaz FotoLocal.
 * @param fila - Fila de la base de datos.
 * @returns Objeto FotoLocal con campos en camelCase.
 */
function mapearFilaFoto(fila: FilaFoto): FotoLocal {
  return {
    id: fila.id,
    informeId: fila.informe_id,
    uriLocal: fila.uri_local,
    mime: fila.mime,
    tamano: fila.tamano,
    hash: fila.hash,
    fechaCaptura: fila.fecha_captura,
    latitud: fila.latitud,
    longitud: fila.longitud,
    estadoSync: fila.estado_sync as EstadoSync,
    serverId: fila.server_id,
    error: fila.error,
    creadoEn: fila.creado_en,
  };
}

/**
 * Convierte un NuevoInformeInput en el payload de evento que se enviará a ApiSiga.
 * @param input - Datos de entrada del informe.
 * @returns Payload compatible con CrearEventoPayload.
 */
function payloadEvento(input: NuevoInformeInput): CrearEventoPayload {
  return {
    id: input.id,
    campanaPotreroId: input.campanaPotreroId,
    tipoEventoId: input.tipoEventoId,
    fecha: input.fecha,
    descripcion: input.descripcion,
    ubicacion: input.ubicacion,
    latitud: input.latitud,
    longitud: input.longitud,
  };
}

/**
 * Crea un nuevo informe localmente en SQLite, junto con sus fotos y la entrada
 * en la cola de sincronización. Todo se hace en una transacción atómica.
 * @param input - Datos del informe a crear.
 * @returns El informe creado con sus fotos y estado de sincronización.
 * @throws Error si no se pudo guardar el informe.
 */
export async function crearInforme(
  input: NuevoInformeInput,
): Promise<InformeLocal> {
  const db = obtenerBaseDeDatos();
  const ahora = new Date().toISOString();
  const payload = JSON.stringify(payloadEvento(input));
  const clave = `${CLAVE_EVENTO}:${input.id}`;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO local_informes (
        id, server_id, usuario_id, empresa_id, campana_potrero_id, potrero_nombre,
        tipo_evento_id, tipo_evento_nombre, fecha, descripcion, ubicacion,
        latitud, longitud, estado_sync, error, version_servidor,
        fotos_total, fotos_sincronizadas, creado_en, actualizado_en
      ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', NULL, NULL, ?, 0, ?, ?)`,
      input.id,
      input.usuarioId,
      input.empresaId,
      input.campanaPotreroId,
      input.potreroNombre,
      input.tipoEventoId,
      input.tipoEventoNombre,
      input.fecha,
      input.descripcion ?? null,
      input.ubicacion ?? null,
      input.latitud ?? null,
      input.longitud ?? null,
      input.fotos.length,
      ahora,
      ahora,
    );

    for (const foto of input.fotos) {
      await db.runAsync(
        `INSERT INTO local_fotos (
          id, informe_id, uri_local, mime, tamano, hash, fecha_captura,
          latitud, longitud, estado_sync, server_id, error, creado_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', NULL, NULL, ?)`,
        foto.id,
        input.id,
        foto.uriLocal,
        foto.mime,
        foto.tamano ?? null,
        foto.hash ?? null,
        foto.fechaCaptura,
        foto.latitud ?? null,
        foto.longitud ?? null,
        ahora,
      );
    }

    await db.runAsync(
      `INSERT INTO sync_cola (
        clave_idempotencia, entidad, accion, entidad_id, version, payload,
        estado, intentos, ultimo_error, proximo_intento, server_id,
        creado_en, actualizado_en
      ) VALUES (?, 'evento', 'Crear', ?, NULL, ?, 'PENDIENTE', 0, NULL, NULL, NULL, ?, ?)`,
      clave,
      input.id,
      payload,
      ahora,
      ahora,
    );
  });

  const creado = await obtenerInforme(input.id);
  if (!creado) {
    throw new Error('No se pudo guardar el informe.');
  }

  return creado;
}

/**
 * Lista todos los informes de un usuario, incluyendo sus fotos y conteo de fotos pendientes.
 * @param usuarioId - ID del usuario.
 * @returns Arreglo de informes locales ordenados por fecha de creación (descendente).
 */
export async function listarInformes(
  usuarioId: string,
): Promise<InformeLocal[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaInforme>(
    'SELECT * FROM local_informes WHERE usuario_id = ? ORDER BY datetime(creado_en) DESC',
    usuarioId,
  );

  const informes: InformeLocal[] = [];
  for (const fila of filas) {
    const fotos = await listarFotos(fila.id);
    informes.push({
      ...mapearFilaInforme(fila),
      fotos,
      fotosPendientes: fotos.filter(
        (foto) => foto.estadoSync !== 'SINCRONIZADO',
      ).length,
    });
  }

  return informes;
}

/**
 * Obtiene un informe por su ID, incluyendo sus fotos y fotos pendientes.
 * @param id - ID del informe.
 * @returns El informe o null si no existe.
 */
export async function obtenerInforme(id: string): Promise<InformeLocal | null> {
  const fila = await obtenerBaseDeDatos().getFirstAsync<FilaInforme>(
    'SELECT * FROM local_informes WHERE id = ?',
    id,
  );

  if (!fila) {
    return null;
  }

  const fotos = await listarFotos(id);
  return {
    ...mapearFilaInforme(fila),
    fotos,
    fotosPendientes: fotos.filter((foto) => foto.estadoSync !== 'SINCRONIZADO')
      .length,
  };
}

/**
 * Lista las fotografías asociadas a un informe, ordenadas por fecha de captura.
 * @param informeId - ID del informe.
 * @returns Arreglo de fotos locales.
 */
export async function listarFotos(informeId: string): Promise<FotoLocal[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaFoto>(
    'SELECT * FROM local_fotos WHERE informe_id = ? ORDER BY datetime(fecha_captura) ASC, id ASC',
    informeId,
  );

  return filas.map(mapearFilaFoto);
}

/**
 * Campos que pueden actualizarse en el estado de un informe.
 */
export interface CambiosEstadoInforme {
  estadoSync?: EstadoSync;
  error?: string | null;
  serverId?: string | null;
  versionServidor?: number | null;
  fotosSincronizadas?: number;
  actualizadoEn?: string;
}

/**
 * Actualiza campos selectos del estado de un informe (estado de sincronización,
 * error, ID de servidor, versión, fotos sincronizadas).
 * @param id - ID del informe.
 * @param cambios - Campos a actualizar.
 */
export async function actualizarEstadoInforme(
  id: string,
  cambios: CambiosEstadoInforme,
): Promise<void> {
  const ahora = cambios.actualizadoEn ?? new Date().toISOString();
  await obtenerBaseDeDatos().runAsync(
    `UPDATE local_informes SET
       estado_sync = COALESCE(?, estado_sync),
       error = CASE WHEN ? THEN ? ELSE error END,
       server_id = COALESCE(?, server_id),
       version_servidor = COALESCE(?, version_servidor),
       fotos_sincronizadas = COALESCE(?, fotos_sincronizadas),
       actualizado_en = ?
     WHERE id = ?`,
    cambios.estadoSync ?? null,
    cambios.error !== undefined ? 1 : 0,
    cambios.error ?? null,
    cambios.serverId ?? null,
    cambios.versionServidor ?? null,
    cambios.fotosSincronizadas ?? null,
    ahora,
    id,
  );
}

/**
 * Marca una fotografía como sincronizada en la base de datos local.
 * @param fotoId - ID de la foto.
 * @param serverId - ID asignado por el servidor.
 */
export async function marcarFotoSincronizada(
  fotoId: string,
  serverId: string,
): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    `UPDATE local_fotos
     SET estado_sync = 'SINCRONIZADO', server_id = ?, error = NULL
     WHERE id = ?`,
    serverId,
    fotoId,
  );
}

/**
 * Actualiza el estado y el error de una fotografía local.
 * @param fotoId - ID de la foto.
 * @param estado - Nuevo estado de sincronización.
 * @param error - Mensaje de error o null.
 */
export async function actualizarEstadoFoto(
  fotoId: string,
  estado: EstadoSync,
  error: string | null,
): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    `UPDATE local_fotos SET estado_sync = ?, error = ? WHERE id = ?`,
    estado,
    error,
    fotoId,
  );
}

/**
 * Registra una entrada en el historial de sincronización (sync_log).
 * @param params.claveIdempotencia - Clave de idempotencia de la operación.
 * @param params.entidad - Tipo de entidad (ej. "evento").
 * @param params.entidadId - ID de la entidad.
 * @param params.resultado - Resultado (Aceptada, Duplicada, Conflicto, Error).
 * @param params.detalle - Detalle adicional del resultado.
 */
export async function registrarRegistroSincronizacion(params: {
  claveIdempotencia: string | null;
  entidad: string;
  entidadId: string;
  resultado: string;
  detalle: string | null;
}): Promise<void> {
  await obtenerBaseDeDatos().runAsync(
    `INSERT INTO sync_log (clave_idempotencia, entidad, entidad_id, resultado, detalle, fecha)
     VALUES (?, ?, ?, ?, ?, ?)`,
    params.claveIdempotencia,
    params.entidad,
    params.entidadId,
    params.resultado,
    params.detalle ?? null,
    new Date().toISOString(),
  );
}

