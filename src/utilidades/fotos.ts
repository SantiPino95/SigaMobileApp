import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Normaliza una foto capturada para que sea compatible con ApiSiga.
 * La API acepta JPG/PNG/WEBP/GIF/BMP y rechaza HEIC. Convertimos a JPEG
 * con compresión 72% para no superar el límite de 10 MB por foto.
 * @param uriOrigen - URI de la foto original capturada por la cámara.
 * @returns URI de la foto normalizada (JPEG comprimida).
 */
export async function normalizarFoto(uriOrigen: string): Promise<string> {
  const resultado = await ImageManipulator.manipulateAsync(
    uriOrigen,
    [],
    {
      compress: 0.72,
      format: ImageManipulator.SaveFormat.JPEG,
    },
  );

  return resultado.uri;
}
