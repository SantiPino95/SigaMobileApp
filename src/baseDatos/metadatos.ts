import { obtenerBaseDeDatos } from '@/src/baseDatos/database';

/**
 * Lee un valor de metadatos de la tabla app_meta.
 * @param clave - Clave del metadato.
 * @returns Valor almacenado o null si no existe.
 */
export async function leerMetadato(clave: string): Promise<string | null> {
  const db = obtenerBaseDeDatos();
  const fila = await db.getFirstAsync<{ valor: string }>(
    'SELECT valor FROM app_meta WHERE clave = ?',
    clave,
  );
  return fila?.valor ?? null;
}

/**
 * Escribe o actualiza un valor de metadatos en la tabla app_meta.
 * @param clave - Clave del metadato.
 * @param valor - Valor a guardar (o null para eliminar).
 */
export async function escribirMetadato(
  clave: string,
  valor: string | null,
): Promise<void> {
  const db = obtenerBaseDeDatos();
  await db.runAsync(
    `INSERT INTO app_meta (clave, valor) VALUES (?, ?)
     ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor`,
    clave,
    valor,
  );
}
