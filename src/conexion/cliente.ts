import { URL_API_BASE, TIEMPO_ESPERA_API_MS } from '@/src/configuracion/conexion';
import { ErrorApi } from '@/src/utilidades/errores';

export interface OpcionesPeticionApi {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
  tiempoEsperaMs?: number;
  headers?: Record<string, string>;
}

export interface DetalleProblema {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

/**
 * Construye la URL completa de un endpoint de la API a partir de su ruta relativa.
 * @param ruta - Ruta relativa del endpoint (con o without barra inicial).
 * @returns URL completa de la API.
 */
export function urlApi(ruta: string): string {
  const limpia = ruta.startsWith('/') ? ruta.slice(1) : ruta;
  return `${URL_API_BASE}${limpia}`;
}

/**
 * Analiza el cuerpo de una respuesta HTTP y lo devuelve como JSON o texto.
 * @param response - Objeto Response de fetch.
 * @returns Contenido parseado o undefined si no hay cuerpo.
 */
async function analizarRespuesta(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const texto = await response.text();
  if (!texto) {
    return undefined;
  }

  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return texto;
  }
}

/**
 * Convierte un cuerpo de respuesta tipo ProblemDetails en un ErrorApi.
 * @param status - Código de estado HTTP.
 * @param cuerpo - Cuerpo de la respuesta (objeto ProblemDetails u otro).
 * @returns Instancia de ErrorApi.
 */
export function convertirProblemasEnError(
  status: number,
  cuerpo: unknown,
): ErrorApi {
  if (cuerpo && typeof cuerpo === 'object') {
    const problema = cuerpo as DetalleProblema;
    return new ErrorApi(
      status,
      problema.title || 'No se pudo completar la operación',
      problema.detail || problema.title || 'No se pudo completar la operación',
      problema.errors ?? {},
    );
  }

  return new ErrorApi(
    status,
    'No se pudo completar la operación',
    typeof cuerpo === 'string' && cuerpo.trim()
      ? cuerpo
      : `La API respondió con el código ${status}.`,
  );
}

/**
 * Crea un ErrorApi a partir del texto crudo de una respuesta HTTP.
 * @param status - Código de estado HTTP.
 * @param texto - Cuerpo de texto de la respuesta.
 * @returns Instancia de ErrorApi.
 */
export function crearErrorDesdeTexto(
  status: number,
  texto: string,
): ErrorApi {
  if (!texto || !texto.trim()) {
    return convertirProblemasEnError(status, undefined);
  }

  try {
    return convertirProblemasEnError(status, JSON.parse(texto) as unknown);
  } catch {
    return convertirProblemasEnError(status, texto);
  }
}

/**
 * Realiza una petición HTTP genérica a ApiSiga.
 * Gestiona timeouts, encabezados de autenticación (Bearer token), parsing de respuesta
 * y conversión de errores de red o de API a ErrorApi.
 * @param ruta - Ruta relativa del endpoint.
 * @param options - Opciones de la petición (método, body, token, timeout, headers).
 * @returns Respuesta parseada de tipo T.
 * @throws ErrorApi si hay error de red, timeout o la API responde con error.
 */
export async function solicitudApi<T>(
  ruta: string,
  options: OpcionesPeticionApi = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    token,
    tiempoEsperaMs = TIEMPO_ESPERA_API_MS,
    headers = {},
  } = options;

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), tiempoEsperaMs);

  try {
    const respuesta = await fetch(urlApi(ruta), {
      method,
      signal: controlador.signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const contenido = await analizarRespuesta(respuesta);

    if (!respuesta.ok) {
      throw convertirProblemasEnError(respuesta.status, contenido);
    }

    return contenido as T;
  } catch (error) {
    if (error instanceof ErrorApi) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new ErrorApi(
        0,
        'La API tardó demasiado en responder',
        'No se pudo conectar con SIGA. Revisá tu conexión e intentá nuevamente.',
      );
    }

    const causa = error instanceof Error && error.message ? ` (${error.message})` : '';
    throw new ErrorApi(
      0,
      'Sin conexión con SIGA',
      `No se pudo conectar con el servidor. Los datos se guardan en el teléfono y se enviarán al recuperar la conexión.${causa}`,
    );
  } finally {
    clearTimeout(temporizador);
  }
}

/**
 * Realiza una petición GET a la API.
 * @param ruta - Ruta relativa del endpoint.
 * @param token - Token de autenticación opcional.
 * @returns Respuesta parseada de tipo T.
 */
export function obtenerApi<T>(
  ruta: string,
  token?: string | null,
): Promise<T> {
  return solicitudApi<T>(ruta, { method: 'GET', token });
}

/**
 * Realiza una petición POST a la API.
 * @param ruta - Ruta relativa del endpoint.
 * @param body - Cuerpo de la petición.
 * @param token - Token de autenticación opcional.
 * @returns Respuesta parseada de tipo T.
 */
export function enviarApi<T>(
  ruta: string,
  body: unknown,
  token?: string | null,
): Promise<T> {
  return solicitudApi<T>(ruta, { method: 'POST', body, token });
}

/**
 * Realiza una petición PUT a la API.
 * @param ruta - Ruta relativa del endpoint.
 * @param body - Cuerpo de la petición.
 * @param token - Token de autenticación opcional.
 * @returns Respuesta parseada de tipo T.
 */
export function actualizarApi<T>(
  ruta: string,
  body: unknown,
  token?: string | null,
): Promise<T> {
  return solicitudApi<T>(ruta, { method: 'PUT', body, token });
}

/**
 * Realiza una petición DELETE a la API.
 * @param ruta - Ruta relativa del endpoint.
 * @param token - Token de autenticación opcional.
 * @returns Promesa vacía al completar.
 */
export function eliminarApi(
  ruta: string,
  token?: string | null,
): Promise<void> {
  return solicitudApi<void>(ruta, { method: 'DELETE', token });
}
