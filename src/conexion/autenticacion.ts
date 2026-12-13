import { obtenerApi, enviarApi } from '@/src/conexion/cliente';
import type { RespuestaInicioSesion, UsuarioSesion } from '@/src/tipos/api';

/**
 * Inicia sesión de un usuario contra ApiSiga.
 * @param email - Correo electrónico del usuario.
 * @param contrasena - Contraseña en texto plano.
 * @returns Datos de la sesión: token, expiración y datos del usuario.
 * @throws ErrorApi si las credenciales son inválidas o no hay conexión.
 */
export function solicitarInicioSesion(
  email: string,
  contrasena: string,
): Promise<RespuestaInicioSesion> {
  return enviarApi<RespuestaInicioSesion>('/api/v1/auth/login', {
    email: email.trim(),
    contrasena,
    forzarCierreSesion: true,
  });
}

/**
 * Obtiene los datos de la sesión actual del usuario autenticado.
 * @param token - Token de autenticación Bearer.
 * @returns Datos del usuario en sesión.
 * @throws ErrorApi si el token es inválido o vencido.
 */
export function obtenerSesionActual(token: string): Promise<UsuarioSesion> {
  return obtenerApi<UsuarioSesion>('/api/v1/auth/yo', token);
}

/**
 * Cierra la sesión del usuario en el servidor (invalida el token remoto).
 * @param token - Token de autenticación Bearer.
 * @throws ErrorApi si falla la petición (se ignora si el backend no tiene el endpoint).
 */
export async function solicitarCierreSesion(token: string): Promise<void> {
  await enviarApi<void>('/api/v1/auth/logout', {}, token);
}

