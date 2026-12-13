/**
 * Error lanzado por la capa de conexión cuando la API de ApiSiga responde
 * con un código de estado HTTP de error o no hay conexión.
 */
export class ErrorApi extends Error {
  /** Código de estado HTTP (0 si es error de red sin respuesta del servidor). */
  readonly status: number;
  /** Título corto del error. */
  readonly title: string;
  /** Detalle completo del error. */
  readonly detail: string;
  /** Errores por campo, si la API los proporciona. */
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    status: number,
    title: string,
    detail?: string,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(detail || title);
    this.name = 'ErrorApi';
    this.status = status;
    this.title = title;
    this.detail = detail || title;
    this.fieldErrors = fieldErrors;
  }
}

/**
 * Extrae un mensaje de error legible para el usuario a partir de cualquier error.
 * @param error - Error capturado (puede ser ErrorApi, Error genérico u otro).
 * @returns Mensaje de texto en español.
 */
export function obtenerMensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi) {
    return error.detail;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Ocurrió un error inesperado. Intentá nuevamente.';
}

/**
 * Determina si un error es de red (el servidor no respondió, código de estado 0).
 * @param error - Error a evaluar.
 * @returns true si es un error de red.
 */
export function esErrorDeRed(error: unknown): boolean {
  return error instanceof ErrorApi && error.status === 0;
}

/**
 * Determina si un error es por sesión vencida (HTTP 401 no autorizado).
 * @param error - Error a evaluar.
 * @returns true si la sesión expiró.
 */
export function esSesionVencida(error: unknown): boolean {
  return error instanceof ErrorApi && error.status === 401;
}
