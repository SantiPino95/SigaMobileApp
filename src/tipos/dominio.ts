import type { EstadoSync } from '@/src/tipos/api';

export type { EstadoSync } from '@/src/tipos/api';

/**
 * Representa un informe guardado localmente en SQLite, listo para sincronizarse con ApiSiga.
 */
export interface InformeLocal {
  /** Identificador local del informe (GUID generado en el móvil). */
  id: string;
  /** Identificador asignado por el servidor tras la sincronización exitosa. */
  serverId: string | null;
  /** Identificador del usuario que creó el informe. */
  usuarioId: string;
  /** Identificador de la empresa del usuario. */
  empresaId: string | null;
  /** Identificador de la campaña-potrero asociada al informe. */
  campanaPotreroId: string;
  /** Nombre del potrero donde ocurrió el evento. */
  potreroNombre: string;
  /** Identificador del tipo de evento. */
  tipoEventoId: string;
  /** Nombre del tipo de evento. */
  tipoEventoNombre: string;
  /** Fecha y hora del evento (ISO 8601). */
  fecha: string;
  /** Descripción opcional del evento. */
  descripcion: string | null;
  /** Ubicación del evento en formato de texto (coordenadas). */
  ubicacion: string | null;
  /** Latitud del evento. */
  latitud: number | null;
  /** Longitud del evento. */
  longitud: number | null;
  /** Estado actual de sincronización del informe. */
  estadoSync: EstadoSync;
  /** Mensaje de error si la sincronización falló. */
  error: string | null;
  /** Versión del servidor tras la sincronización. */
  versionServidor: number | null;
  /** Fecha y hora de creación local. */
  creadoEn: string;
  /** Fecha y hora de última actualización local. */
  actualizadoEn: string;
  /** Fotografías asociadas al informe. */
  fotos: FotoLocal[];
  /** Cantidad de fotos aún no sincronizadas. */
  fotosPendientes: number;
}

/**
 * Representa una fotografía capturada localmente y asociada a un informe.
 */
export interface FotoLocal {
  /** Identificador único de la foto (GUID generado en el móvil). */
  id: string;
  /** Identificador del informe al que pertenece la foto. */
  informeId: string;
  /** Ruta local del archivo de imagen en el dispositivo. */
  uriLocal: string;
  /** Tipo MIME de la imagen (ej. image/jpeg). */
  mime: string;
  /** Tamaño del archivo en bytes. */
  tamano: number | null;
  /** Hash del archivo para verificación de integridad. */
  hash: string | null;
  /** Fecha y hora de captura (ISO 8601). */
  fechaCaptura: string;
  /** Latitud donde se tomó la foto. */
  latitud: number | null;
  /** Longitud donde se tomó la foto. */
  longitud: number | null;
  /** Estado de sincronización de la foto. */
  estadoSync: EstadoSync;
  /** Identificador asignado por el servidor tras subir la foto. */
  serverId: string | null;
  /** Mensaje de error si la subida falló. */
  error: string | null;
  /** Fecha y hora de creación local. */
  creadoEn: string;
}

/**
 * Datos de entrada para crear una nueva fotografía local.
 */
export interface NuevaFotoInput {
  /** Identificador único de la foto. */
  id: string;
  /** Ruta local del archivo de imagen. */
  uriLocal: string;
  /** Tipo MIME de la imagen. */
  mime: string;
  /** Tamaño del archivo en bytes. */
  tamano: number | null;
  /** Hash del archivo. */
  hash: string | null;
  /** Fecha y hora de captura (ISO 8601). */
  fechaCaptura: string;
  /** Latitud de captura. */
  latitud: number | null;
  /** Longitud de captura. */
  longitud: number | null;
}

/**
 * Datos de entrada para crear un nuevo informe localmente.
 * Se usa para guardar en SQLite y luego enviar a ApiSiga.
 */
export interface NuevoInformeInput {
  /** Identificador local del informe (GUID). */
  id: string;
  /** Identificador del usuario que crea el informe. */
  usuarioId: string;
  /** Identificador de la empresa del usuario. */
  empresaId: string | null;
  /** Identificador de la campaña-potrero. */
  campanaPotreroId: string;
  /** Nombre del potrero. */
  potreroNombre: string;
  /** Identificador del tipo de evento. */
  tipoEventoId: string;
  /** Nombre del tipo de evento. */
  tipoEventoNombre: string;
  /** Fecha del evento (ISO 8601). */
  fecha: string;
  /** Descripción opcional del evento. */
  descripcion: string | null;
  /** Ubicación del evento. */
  ubicacion: string | null;
  /** Latitud del evento. */
  latitud: number | null;
  /** Longitud del evento. */
  longitud: number | null;
  /** Fotografías asociadas al informe. */
  fotos: NuevaFotoInput[];
}

/**
 * Representa un elemento en la cola de sincronización local.
 * Guarda operaciones pendientes de enviar a ApiSiga.
 */
export interface ColaSyncItem {
  /** Clave de idempotencia para evitar envíos duplicados. */
  claveIdempotencia: string;
  /** Tipo de entidad (ej. "evento"). */
  entidad: string;
  /** Acción a realizar (Crear, Actualizar, Eliminar). */
  accion: string;
  /** Identificador de la entidad afectada. */
  entidadId: string;
  /** Versión de la entidad. */
  version: number | null;
  /** Payload serializado (JSON) con los datos de la entidad. */
  payload: string;
  /** Estado actual de la operación en la cola. */
  estado: EstadoSync;
  /** Cantidad de intentos de sincronización realizados. */
  intentos: number;
  /** Último mensaje de error, si falló. */
  ultimoError: string | null;
  /** Fecha y hora del próximo intento programado. */
  proximoIntento: string | null;
  /** Identificador asignado por el servidor. */
  serverId: string | null;
  /** Fecha y hora de creación de la operación. */
  creadoEn: string;
  /** Fecha y hora de última actualización de la operación. */
  actualizadoEn: string;
}

