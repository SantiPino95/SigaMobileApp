import { obtenerApi } from '@/src/conexion/cliente';
import type {
  Campana,
  Establecimiento,
  Potrero,
  TipoEvento,
  TipoTarea,
} from '@/src/tipos/api';

/**
 * Construye la ruta de un endpoint de catálogo añadiendo el parámetro empresaId
 * y parámetros extra opcionales.
 * @param ruta - Ruta base del endpoint.
 * @param empresaId - ID de la empresa (opcional).
 * @param extra - Parámetros de consulta adicionales.
 * @returns Ruta con parámetros de consulta.
 */
function rutaConEmpresa(
  ruta: string,
  empresaId: string | null | undefined,
  extra: Record<string, string> = {},
): string {
  const parametros = new URLSearchParams(extra);
  if (empresaId) {
    parametros.set('empresaId', empresaId);
  }

  const consulta = parametros.toString();
  return consulta ? `${ruta}?${consulta}` : ruta;
}

/**
 * Descarga el listado de campañas desde ApiSiga.
 * @param token - Token de autenticación Bearer.
 * @param empresaId - ID de la empresa (opcional).
 * @returns Lista de campañas.
 */
export function listarCampanas(
  token: string,
  empresaId?: string | null,
): Promise<Campana[]> {
  return obtenerApi<Campana[]>(
    rutaConEmpresa('/api/v1/campanas', empresaId, {
      incluirAnuladas: 'false',
    }),
    token,
  );
}

/**
 * Descarga el listado de potreros desde ApiSiga.
 * @param token - Token de autenticación Bearer.
 * @param empresaId - ID de la empresa (opcional).
 * @returns Lista de potreros.
 */
export function listarPotreros(
  token: string,
  empresaId?: string | null,
): Promise<Potrero[]> {
  return obtenerApi<Potrero[]>(
    rutaConEmpresa('/api/v1/potreros', empresaId, {
      incluirInactivos: 'false',
    }),
    token,
  );
}

/**
 * Descarga el listado de establecimientos desde ApiSiga.
 * @param token - Token de autenticación Bearer.
 * @param empresaId - ID de la empresa (opcional).
 * @returns Lista de establecimientos.
 */
export function listarEstablecimientos(
  token: string,
  empresaId?: string | null,
): Promise<Establecimiento[]> {
  return obtenerApi<Establecimiento[]>(
    rutaConEmpresa('/api/v1/establecimientos', empresaId, {
      incluirInactivos: 'false',
    }),
    token,
  );
}

/**
 * Descarga el listado de tipos de evento desde ApiSiga.
 * @param token - Token de autenticación Bearer.
 * @param empresaId - ID de la empresa (opcional).
 * @returns Lista de tipos de evento.
 */
export function listarTiposEvento(
  token: string,
  empresaId?: string | null,
): Promise<TipoEvento[]> {
  return obtenerApi<TipoEvento[]>(
    rutaConEmpresa('/api/v1/tipos-evento', empresaId, {
      incluirInactivos: 'false',
    }),
    token,
  );
}

/**
 * Descarga el listado de tipos de tarea desde ApiSiga.
 * @param token - Token de autenticación Bearer.
 * @param empresaId - ID de la empresa (opcional).
 * @returns Lista de tipos de tarea.
 */
export function listarTiposTarea(
  token: string,
  empresaId?: string | null,
): Promise<TipoTarea[]> {
  return obtenerApi<TipoTarea[]>(
    rutaConEmpresa('/api/v1/tipos-tarea', empresaId, {
      incluirInactivos: 'false',
    }),
    token,
  );
}

