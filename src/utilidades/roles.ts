import type { RolUsuario } from '@/src/tipos/api';

/**
 * Etiquetas legibles en español para cada rol de usuario.
 */
export const ETIQUETAS_ROL: Record<RolUsuario, string> = {
  AdministradorGeneral: 'Administrador general',
  AdministradorEmpresa: 'Administrador de empresa',
  IngenieroAgronomo: 'Ingeniero agrónomo',
  OperarioCampo: 'Operario de campo',
  Contratista: 'Contratista',
};

/**
 * Devuelve la etiqueta legible de un rol.
 * @param rol - Rol de usuario (puede ser null o undefined).
 * @returns Texto legible del rol, o cadena vacía si no se reconoce.
 */
export function obtenerEtiquetaRol(rol: RolUsuario | null | undefined): string {
  return rol ? ETIQUETAS_ROL[rol] : '';
}

/**
 * Determina si un rol corresponde a personal de campo.
 * @param rol - Rol de usuario.
 * @returns true si es Operario de campo, Ingeniero agrónomo o Contratista.
 */
export function esRolDeCampo(rol: RolUsuario | null | undefined): boolean {
  return (
    rol === 'OperarioCampo' ||
    rol === 'IngenieroAgronomo' ||
    rol === 'Contratista'
  );
}

/**
 * Determina si un rol puede registrar eventos/informes en la app.
 * La API solo permite registrar eventos a ingenieros y operarios.
 * @param rol - Rol de usuario.
 * @returns true si puede registrar eventos.
 */
export function puedeRegistrarEvento(rol: RolUsuario | null | undefined): boolean {
  return rol === 'OperarioCampo' || rol === 'IngenieroAgronomo';
}

/**
 * Determina si un rol puede ejecutar tareas asignadas.
 * @param rol - Rol de usuario.
 * @returns true si es Operario de campo o Contratista.
 */
export function puedeEjecutarTareas(rol: RolUsuario | null | undefined): boolean {
  return rol === 'OperarioCampo' || rol === 'Contratista';
}

/**
 * Determina si un rol puede verificar tareas.
 * @param rol - Rol de usuario.
 * @returns true si es Ingeniero agrónomo o Administrador de empresa.
 */
export function puedeVerificarTareas(rol: RolUsuario | null | undefined): boolean {
  return rol === 'IngenieroAgronomo' || rol === 'AdministradorEmpresa';
}

