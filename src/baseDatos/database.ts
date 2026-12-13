import * as SQLite from 'expo-sqlite';

import { ESQUEMA_SQL } from '@/src/baseDatos/schema';

let baseDeDatos: SQLite.SQLiteDatabase | null = null;

/**
 * Obtiene la instancia de la base de datos SQLite, abriéndola si aún no existe.
 * @returns Instancia de SQLiteDatabase.
 */
export function obtenerBaseDeDatos(): SQLite.SQLiteDatabase {
  if (!baseDeDatos) {
    baseDeDatos = SQLite.openDatabaseSync('siga.db');
  }

  return baseDeDatos;
}

/**
 * Inicializa la base de datos ejecutando el esquema SQL (crea tablas e índices si no existen).
 */
export async function inicializarBaseDeDatos(): Promise<void> {
  const db = obtenerBaseDeDatos();
  await db.execAsync(ESQUEMA_SQL);
}
