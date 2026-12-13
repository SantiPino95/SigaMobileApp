/**
 * Roles de usuario definidos por la API de SIGA.
 * Cada rol determina qué acciones puede realizar el operario en la app.
 */
export type RolUsuario =
  | 'AdministradorGeneral'
  | 'AdministradorEmpresa'
  | 'IngenieroAgronomo'
  | 'OperarioCampo'
  | 'Contratista';

/**
 * Estados posibles de una campaña agrícola.
 */
export type EstadoCampana = 'Planificada' | 'Activa' | 'Cerrada' | 'Anulada';

/**
 * Estados posibles de un evento/informe registrado.
 */
export type EstadoEvento = 'Registrado' | 'Anulado';

/**
 * Estados de sincronización de un informe o foto entre el teléfono y ApiSiga.
 * - PENDIENTE: listo para enviarse pero aún no se envió.
 * - SINCRONIZANDO: se está enviando ahora mismo.
 * - SINCRONIZADO: ya se confirmó en el servidor.
 * - ERROR: falló el envío y se puede reintentar.
 * - CONFLICTO: el servidor rechazó el informe por un conflicto de datos.
 */
export type EstadoSync =
  | 'PENDIENTE'
  | 'SINCRONIZANDO'
  | 'SINCRONIZADO'
  | 'ERROR'
  | 'CONFLICTO';

/**
 * Datos del usuario que inició sesión, devueltos por la API tras el login.
 */
export interface UsuarioSesion {
  /** Identificador único del usuario en el sistema. */
  id: string;
  /** Nombre completo del usuario. */
  nombre: string;
  /** Correo electrónico del usuario. */
  email: string;
  /** Rol asignado al usuario (define sus permisos en la app). */
  rol: RolUsuario;
  /** Identificador de la empresa a la que pertenece el usuario. */
  empresaId: string | null;
  /** Nombre legible de la empresa. */
  empresaNombre: string | null;
  /** IDs de establecimientos asignados al usuario (alcance de operación). */
  establecimientoIds: string[];
  /** Etiqueta descriptiva del alcance del usuario (ej. "Norte", "Sur"). */
  etiquetaAlcance: string;
}

/**
 * Respuesta del endpoint de inicio de sesión.
 * Contiene el token de autenticación, su fecha de expiración y los datos del usuario.
 */
export interface RespuestaInicioSesion {
  /** Token JWT usado para autenticar peticiones posteriores a la API. */
  token: string;
  /** Fecha y hora en que expira el token (formato ISO 8601). */
  expira: string;
  /** Datos del usuario autenticado. */
  usuario: UsuarioSesion;
}

export interface CampanaPotrero {
  /** Identificador único de la relación campaña-potrero. */
  id: string;
  /** Identificador de la campaña (se completa al leer desde SQLite). */
  campanaId?: string;
  /** Identificador del potrero. */
  potreroId: string;
  /** Nombre legible del potrero. */
  potreroNombre: string;
  /** Fecha de inicio del periodo del potrero en la campaña. */
  fechaInicio: string;
  /** Fecha de fin del periodo del potrero en la campaña. */
  fechaFin: string | null;
  /** Estado de la campaña a la que pertenece este potrero. */
  estado: EstadoCampana;
  /** Versión del registro (para control de cambios). */
  version: number;
  /** Identificador del establecimiento al que pertenece el potrero. */
  establecimientoId?: string | null;
}

export interface Campana {
  /** Identificador único de la campaña. */
  id: string;
  /** Identificador de la empresa dueña de la campaña. */
  empresaId: string;
  /** Nombre de la campaña. */
  nombre: string;
  /** Identificador del cultivo asociado. */
  cultivoId: string;
  /** Nombre del cultivo. */
  cultivoNombre: string;
  /** Fecha de inicio de la campaña. */
  fechaInicio: string;
  /** Fecha de fin de la campaña. */
  fechaFin: string | null;
  /** Estado actual de la campaña. */
  estado: EstadoCampana;
  /** Fecha de creación del registro. */
  fechaCreacion: string;
  /** Versión del registro. */
  version: number;
  /** Potreros asociados a esta campaña. */
  potreros: CampanaPotrero[];
}

export interface Potrero {
  /** Identificador único del potrero. */
  id: string;
  /** Identificador de la empresa. */
  empresaId: string;
  /** Identificador del establecimiento al que pertenece el potrero. */
  establecimientoId: string;
  /** Nombre del establecimiento. */
  establecimientoNombre: string;
  /** Nombre del potrero. */
  nombre: string;
  /** Superficie en hectáreas. */
  superficieHa: number | null;
  /** Límites geográficos del potrero. */
  limites: string | null;
  /** Indica si el potrero está activo. */
  activo: boolean;
  /** Fecha de creación del registro. */
  fechaCreacion: string;
  /** Versión del registro. */
  version: number;
}

export interface Establecimiento {
  /** Identificador único del establecimiento. */
  id: string;
  /** Identificador de la empresa. */
  empresaId: string;
  /** Nombre de la empresa. */
  empresaNombre: string;
  /** Nombre del establecimiento. */
  nombre: string;
  /** Ubicación geográfica o dirección del establecimiento. */
  ubicacion: string | null;
  /** Responsables asignados al establecimiento. */
  responsables: string | null;
  /** Superficie en hectáreas. */
  superficieHa: number | null;
  /** Indica si el establecimiento está activo. */
  activo: boolean;
  /** Fecha de creación del registro. */
  fechaCreacion: string;
  /** Versión del registro. */
  version: number;
}

export interface TipoEvento {
  /** Identificador único del tipo de evento. */
  id: string;
  /** Identificador de la empresa. */
  empresaId: string;
  /** Nombre del tipo de evento (ej. "Fuga de agua", "Siembra"). */
  nombre: string;
  /** Indica si el tipo de evento está activo. */
  activo: boolean;
  /** Versión del registro. */
  version: number;
}

export interface TipoTarea {
  /** Identificador único del tipo de tarea. */
  id: string;
  /** Identificador de la empresa. */
  empresaId: string;
  /** Nombre del tipo de tarea. */
  nombre: string;
  /** Indica si el tipo de tarea está activo. */
  activo: boolean;
  /** Versión del registro. */
  version: number;
}

export interface Fotografia {
  /** Identificador único de la fotografía. */
  id: string;
  /** Identificador del evento al que pertenece la foto. */
  eventoId: string;
  /** Fecha y hora en que se capturó la foto (ISO 8601). */
  fechaCaptura: string;
  /** Latitud donde se tomó la foto. */
  latitud: number | null;
  /** Longitud donde se tomó la foto. */
  longitud: number | null;
  /** Ruta o nombre del archivo de la foto. */
  archivo: string;
  /** Indica si la foto es visible en la app. */
  visible: boolean;
  /** Motivo por el cual la foto fue ocultada, si aplica. */
  motivoOcultamiento: string | null;
  /** Fecha de creación del registro. */
  fechaCreacion: string;
  /** Versión del registro. */
  version: number;
}

export interface Evento {
  /** Identificador único del evento en el servidor. */
  id: string;
  /** Identificador de la empresa. */
  empresaId: string;
  /** Identificador de la campaña-potrero asociada. */
  campanaPotreroId: string;
  /** Nombre del potrero. */
  potreroNombre: string;
  /** Identificador del tipo de evento. */
  tipoEventoId: string;
  /** Nombre del tipo de evento. */
  tipoEventoNombre: string;
  /** Fecha del evento. */
  fecha: string;
  /** Descripción opcional del evento. */
  descripcion: string | null;
  /** Ubicación del evento (texto). */
  ubicacion: string | null;
  /** Latitud del evento. */
  latitud: number | null;
  /** Longitud del evento. */
  longitud: number | null;
  /** Identificador del usuario que registró el evento. */
  registradoPorId: string | null;
  /** Nombre del usuario que registró el evento. */
  registradoPor: string | null;
  /** Estado del evento. */
  estado: EstadoEvento;
  /** Motivo de anulación, si el evento fue anulado. */
  motivoAnulacion: string | null;
  /** Fecha de creación del registro. */
  fechaCreacion: string;
  /** Versión del registro. */
  version: number;
  /** Fotografías asociadas al evento. */
  fotografias: Fotografia[];
}

export interface CrearEventoPayload {
  /** Identificador local del evento (GUID generado en el móvil). */
  id?: string;
  /** Identificador de la campaña-potrero. */
  campanaPotreroId: string;
  /** Identificador del tipo de evento. */
  tipoEventoId: string;
  /** Fecha del evento (ISO 8601). */
  fecha: string;
  /** Descripción opcional del evento. */
  descripcion?: string | null;
  /** Ubicación opcional del evento. */
  ubicacion?: string | null;
  /** Latitud opcional del evento. */
  latitud?: number | null;
  /** Longitud opcional del evento. */
  longitud?: number | null;
}

export type AccionSincronizacion = 'Crear' | 'Actualizar' | 'Eliminar';

export interface OperacionSincronizacion {
  /** Clave de idempotencia para evitar envíos duplicados al servidor. */
  claveIdempotencia: string;
  /** Tipo de entidad (ej. "evento"). */
  entidad: string;
  /** Acción a realizar (Crear, Actualizar, Eliminar). */
  accion: AccionSincronizacion;
  /** Identificador de la entidad afectada. */
  entidadId: string;
  /** Versión opcional de la entidad. */
  version?: number | null;
  /** Datos completos de la entidad a sincronizar. */
  datos: unknown;
}

export interface ResultadoSincronizacion {
  /** Clave de idempotencia de la operación. */
  claveIdempotencia: string;
  /** Tipo de entidad. */
  entidad: string;
  /** Identificador de la entidad. */
  entidadId: string;
  /** Resultado de la operación en el servidor. */
  resultado: 'Aceptada' | 'Duplicada' | 'Conflicto' | 'Error';
  /** Detalle adicional del resultado. */
  detalle: string | null;
  /** Identificador asignado por el servidor (si fue aceptada). */
  idServidor: string | null;
  /** Versión del servidor tras la operación. */
  versionServidor: number | null;
}
