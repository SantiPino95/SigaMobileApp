import { Directory, File, Paths } from 'expo-file-system';

/**
 * Obtiene el directorio raíz donde se almacenan las carpetas de informes.
 */
function directorioRaizInformes(): Directory {
  return new Directory(Paths.document, 'informes');
}

/**
 * Obtiene (y crea si no existe) el directorio local de un informe específico.
 * @param informeId - Identificador del informe.
 */
export function directorioDelInforme(informeId: string): Directory {
  const directorio = new Directory(directorioRaizInformes(), informeId);
  directorio.create({ intermediates: true, idempotent: true });
  return directorio;
}

/**
 * Guarda una foto localmente dentro de la carpeta de su informe.
 * @param params.informeId - ID del informe al que pertenece la foto.
 * @param params.fotoId - ID único de la foto.
 * @param params.uriOrigen - URI temporal de la foto capturada.
 * @returns Objeto con la URI definitiva y el tamaño del archivo guardado.
 */
export async function guardarFotoLocal(params: {
  informeId: string;
  fotoId: string;
  uriOrigen: string;
}): Promise<{ uri: string; tamano: number | null }> {
  const directorio = directorioDelInforme(params.informeId);
  const origen = new File(params.uriOrigen);
  const destino = new File(directorio, `${params.fotoId}.jpg`);

  await origen.copy(destino, { overwrite: true });

  return {
    uri: destino.uri,
    tamano: destino.exists ? destino.size : null,
  };
}

/**
 * Verifica si un archivo existe en la ruta dada.
 * @param uri - Ruta del archivo a verificar.
 * @returns true si el archivo existe.
 */
export function archivoExiste(uri: string): boolean {
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

/**
 * Elimina un archivo local si existe. No lanza error si falla (limpieza opcional).
 * @param uri - Ruta del archivo a eliminar.
 */
export function borrarArchivo(uri: string): void {
  try {
    const archivo = new File(uri);
    if (archivo.exists) {
      archivo.delete();
    }
  } catch {
    // La limpieza de archivos no debe romper el flujo principal.
  }
}

/**
 * Obtiene el tamaño de un archivo en bytes.
 * @param uri - Ruta del archivo.
 * @returns Tamaño en bytes, o null si no se puede leer.
 */
export function obtenerTamanoArchivo(uri: string): number | null {
  try {
    const archivo = new File(uri);
    return archivo.exists ? archivo.size : null;
  } catch {
    return null;
  }
}
