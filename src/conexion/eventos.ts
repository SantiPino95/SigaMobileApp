import { File, UploadType } from 'expo-file-system';
import { Platform } from 'react-native';

import { URL_API_BASE } from '@/src/configuracion/conexion';
import {
  crearErrorDesdeTexto,
  obtenerApi,
  solicitudApi,
} from '@/src/conexion/cliente';
import { ErrorApi } from '@/src/utilidades/errores';
import { archivoExiste } from '@/src/utilidades/archivos';
import type { CrearEventoPayload, Evento } from '@/src/tipos/api';

/**
 * Registra un nuevo evento (informe) en ApiSiga.
 * @param token - Token de autenticación Bearer.
 * @param payload - Datos del evento a crear.
 * @returns El evento creado con su ID y versión del servidor.
 * @throws ErrorApi si falla la creación o no hay conexión.
 */
export function registrarEvento(
  token: string,
  payload: CrearEventoPayload,
): Promise<Evento> {
  return solicitudApi<Evento>('/api/v1/eventos', {
    method: 'POST',
    body: payload,
    token,
  });
}

/**
 * Lista eventos de la API con filtros opcionales.
 * @param token - Token de autenticación Bearer.
 * @param filtros - Filtros opcionales: campaña, potrero, fecha desde/hasta.
 * @returns Lista de eventos.
 * @throws ErrorApi si falla la consulta o no hay conexión.
 */
export function listarEventos(
  token: string,
  filtros: {
    campanaId?: string;
    potreroId?: string;
    desde?: string;
    hasta?: string;
  } = {},
): Promise<Evento[]> {
  const parametros = new URLSearchParams();
  if (filtros.campanaId) parametros.set('campanaId', filtros.campanaId);
  if (filtros.potreroId) parametros.set('potreroId', filtros.potreroId);
  if (filtros.desde) parametros.set('desde', filtros.desde);
  if (filtros.hasta) parametros.set('hasta', filtros.hasta);

  const consulta = parametros.toString();
  return obtenerApi<Evento[]>(
    `/api/v1/eventos${consulta ? `?${consulta}` : ''}`,
    token,
  );
}

/**
 * Sube una fotografía al servidor de ApiSiga asociada a un evento.
 * Soporta upload nativo multipart en móvil y FormData en web.
 * @param token - Token de autenticación Bearer.
 * @param eventoId - ID del evento al que pertenece la foto.
 * @param foto - Datos de la foto (URI, nombre, MIME, fecha, coordenadas, ID opcional).
 * @returns Respuesta del servidor (parseada como JSON si aplica).
 * @throws ErrorApi si la foto no existe localmente, falla la subida o no hay conexión.
 */
export async function subirFotografia(
  token: string,
  eventoId: string,
  foto: {
    uri: string;
    nombre: string;
    mime: string;
    fechaCaptura: string;
    latitud: number | null;
    longitud: number | null;
    id?: string;
  },
): Promise<unknown> {
  const url = `${URL_API_BASE}api/v1/eventos/${eventoId}/fotografias`;
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), 60000);

  try {
    if (Platform.OS !== 'web' && !archivoExiste(foto.uri)) {
      throw new ErrorApi(
        0,
        'No se encontró la foto local',
        `La foto ${foto.nombre} ya no está en el teléfono. Se conserva el informe para que puedas reintentarlo.`,
      );
    }

    const parametros: Record<string, string> = {
      fechaCaptura: foto.fechaCaptura,
    };
    if (foto.latitud != null) parametros.latitud = String(foto.latitud);
    if (foto.longitud != null) parametros.longitud = String(foto.longitud);
    if (foto.id) parametros.id = foto.id;

    let estado: number;
    let texto: string;

    if (Platform.OS !== 'web') {
      // Upload nativo multipart: evita fallos de `fetch` con URIs file://
      // en React Native con la arquitectura nueva.
      const archivo = new File(foto.uri);
      const resultado = await archivo.upload(url, {
        httpMethod: 'POST',
        uploadType: UploadType.MULTIPART,
        fieldName: 'archivo',
        mimeType: foto.mime || 'image/jpeg',
        parameters: parametros,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        signal: controlador.signal,
      });
      estado = resultado.status;
      texto = resultado.body;
    } else {
      const form = new FormData();
      form.append('archivo', {
        uri: foto.uri,
        name: foto.nombre,
        type: foto.mime,
      } as unknown as Blob);
      for (const [clave, valor] of Object.entries(parametros)) {
        form.append(clave, valor);
      }

      const respuesta = await fetch(url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: form,
        signal: controlador.signal,
      });
      estado = respuesta.status;
      texto = await respuesta.text();
    }

    if (estado < 200 || estado >= 300) {
      console.warn('[sincronizacion][foto] respuesta HTTP', estado, texto);
      throw crearErrorDesdeTexto(estado, texto);
    }

    return texto ? (JSON.parse(texto) as unknown) : undefined;
  } catch (error) {
    if (error instanceof ErrorApi) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new ErrorApi(
        0,
        'La subida tardó demasiado',
        'No se pudo subir la foto. Revisá tu conexión e intentá nuevamente.',
      );
    }

    const causa = error instanceof Error && error.message ? ` (${error.message})` : '';
    console.warn('[sincronizacion][foto] fallo', error);
    throw new ErrorApi(
      0,
      'Sin conexión con SIGA',
      `No se pudo subir la foto. Se guardó en el teléfono y se enviará al recuperar la conexión.${causa}`,
    );
  } finally {
    clearTimeout(temporizador);
  }
}

