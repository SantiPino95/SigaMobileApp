import { create } from 'zustand';

import { solicitarInicioSesion, solicitarCierreSesion } from '@/src/conexion/autenticacion';
import {
  eliminarElementoSeguro,
  obtenerElementoSeguro,
  guardarElementoSeguro,
} from '@/src/almacenamiento/almacenamientoSeguro';
import type { RespuestaInicioSesion, UsuarioSesion } from '@/src/tipos/api';

const CLAVE_SESION = 'sesion.v1';

interface SesionGuardada {
  token: string;
  expira: string;
  usuario: UsuarioSesion;
}

export type EstadoSesion = 'cargando' | 'anonimo' | 'autenticado';

interface TiendaSesion {
  estado: EstadoSesion;
  token: string | null;
  expira: string | null;
  usuario: UsuarioSesion | null;
  error: string | null;
  hidratarSesion: () => Promise<void>;
  iniciarSesion: (email: string, contrasena: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
  actualizarUsuario: (usuario: UsuarioSesion) => Promise<void>;
  tokenVencido: () => boolean;
}

function sesionEsValida(valor: unknown): valor is SesionGuardada {
  if (!valor || typeof valor !== 'object') {
    return false;
  }

  const sesion = valor as Partial<SesionGuardada>;
  return Boolean(
    sesion.token &&
      sesion.expira &&
      sesion.usuario &&
      typeof sesion.usuario.id === 'string' &&
      typeof sesion.usuario.email === 'string',
  );
}

async function persistirSesion(sesion: SesionGuardada): Promise<void> {
  await guardarElementoSeguro(CLAVE_SESION, JSON.stringify(sesion));
}

/**
 * Store de Zustand que gestiona la sesión de autenticación del usuario.
 * Almacena el token de forma segura y permite iniciar sesión, cerrar sesión
 * y verificar si el token expiró.
 */
export const useTiendaSesion = create<TiendaSesion>((set, get) => ({
  estado: 'cargando',
  token: null,
  expira: null,
  usuario: null,
  error: null,

  /**
   * Recupera la sesión guardada en almacenamiento seguro al iniciar la app.
   * Si no hay sesión válida, deja el estado como 'anonimo'.
   */
  hidratarSesion: async () => {
    try {
      const guardado = await obtenerElementoSeguro(CLAVE_SESION);
      if (!guardado) {
        set({ estado: 'anonimo' });
        return;
      }

      const sesion = JSON.parse(guardado) as unknown;
      if (!sesionEsValida(sesion)) {
        await eliminarElementoSeguro(CLAVE_SESION);
        set({ estado: 'anonimo' });
        return;
      }

      set({
        estado: 'autenticado',
        token: sesion.token,
        expira: sesion.expira,
        usuario: sesion.usuario,
        error: null,
      });
    } catch {
      set({ estado: 'anonimo', error: 'No se pudo recuperar la sesión.' });
    }
  },

  /**
   * Inicia sesión del usuario contra ApiSiga, guarda el token de forma segura
   * y actualiza el estado del store.
   * @param email - Correo del usuario.
   * @param contrasena - Contraseña del usuario.
   */
  iniciarSesion: async (email, contrasena) => {
    set({ error: null });
    const respuesta: RespuestaInicioSesion = await solicitarInicioSesion(
      email,
      contrasena,
    );

    const sesion: SesionGuardada = {
      token: respuesta.token,
      expira: respuesta.expira,
      usuario: respuesta.usuario,
    };

    await persistirSesion(sesion);
    set({
      estado: 'autenticado',
      token: sesion.token,
      expira: sesion.expira,
      usuario: sesion.usuario,
      error: null,
    });
  },

  /**
   * Cierra la sesión del usuario: notifica al servidor (si existe el endpoint),
   * elimina el token almacenado y reinicia el estado.
   */
  cerrarSesion: async () => {
    const token = get().token;
    if (token) {
      // Intentamos avisar al servidor para que invalide la sesión remota.
      // Si el backend no tiene el endpoint de cierre de sesión, seguimos borrando localmente.
      try {
        await solicitarCierreSesion(token);
      } catch {
        // Ignoramos errores: el servidor puede no tener el endpoint aún.
      }
    }

    await eliminarElementoSeguro(CLAVE_SESION);
    set({
      estado: 'anonimo',
      token: null,
      expira: null,
      usuario: null,
      error: null,
    });
  },

  /**
   * Actualiza los datos del usuario en la sesión sin cerrar ni abrir una nueva.
   * @param usuario - Nuevos datos del usuario.
   */
  actualizarUsuario: async (usuario) => {
    const token = get().token;
    const expira = get().expira;
    if (!token || !expira) {
      return;
    }

    const sesion: SesionGuardada = { token, expira, usuario };
    await persistirSesion(sesion);
    set({ usuario });
  },

  /**
   * Verifica si el token de sesión ha expirado.
   * @returns true si el token es nulo o su fecha de expiración ya pasó.
   */
  tokenVencido: () => {
    const expira = get().expira;
    if (!expira) {
      return true;
    }

    const fecha = new Date(expira).getTime();
    return Number.isNaN(fecha) || fecha <= Date.now();
  },
}));

