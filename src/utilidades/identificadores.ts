import * as Crypto from 'expo-crypto';

/**
 * Genera un identificador único (UUID v4) para usar como ID local de informes,
 * fotos y claves de idempotencia en la cola de sincronización.
 * @returns String UUID v4.
 */
export function nuevoIdentificador(): string {
  return Crypto.randomUUID();
}
