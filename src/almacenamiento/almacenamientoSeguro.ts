import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/** Prefijo para las claves de almacenamiento seguro, evitando colisiones con otras apps. */
const PREFIJO_CLAVE = 'siga.mobile.';

/**
 * Obtiene el almacenamiento web (localStorage) si la app corre en web.
 * @returns Objeto Storage o null si no es web.
 */
function almacenamientoWeb(): Storage | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }

  return window.localStorage;
}

/**
 * Obtiene un valor almacenado de forma segura (token de sesión, etc.).
 * En web usa localStorage; en móvil usa expo-secure-store.
 * @param clave - Clave del valor a obtener.
 * @returns Valor almacenado o null si no existe.
 */
export async function obtenerElementoSeguro(clave: string): Promise<string | null> {
  const storage = almacenamientoWeb();
  if (storage) {
    return storage.getItem(PREFIJO_CLAVE + clave);
  }

  return SecureStore.getItemAsync(PREFIJO_CLAVE + clave);
}

/**
 * Guarda un valor de forma segura.
 * @param clave - Clave bajo la cual guardar.
 * @param valor - Valor (string) a guardar.
 */
export async function guardarElementoSeguro(
  clave: string,
  valor: string,
): Promise<void> {
  const storage = almacenamientoWeb();
  if (storage) {
    storage.setItem(PREFIJO_CLAVE + clave, valor);
    return;
  }

  await SecureStore.setItemAsync(PREFIJO_CLAVE + clave, valor);
}

/**
 * Elimina un valor almacenado de forma segura.
 * @param clave - Clave del valor a eliminar.
 */
export async function eliminarElementoSeguro(clave: string): Promise<void> {
  const storage = almacenamientoWeb();
  if (storage) {
    storage.removeItem(PREFIJO_CLAVE + clave);
    return;
  }

  await SecureStore.deleteItemAsync(PREFIJO_CLAVE + clave);
}
