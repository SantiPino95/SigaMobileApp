import { enviarApi } from '@/src/conexion/cliente';
import { registrarEvento, subirFotografia } from '@/src/conexion/eventos';
import { MODO_SINCRONIZACION } from '@/src/configuracion/conexion';
import {
  actualizarEstadoFoto,
  actualizarEstadoInforme,
  marcarFotoSincronizada,
  obtenerInforme,
  registrarRegistroSincronizacion,
} from '@/src/baseDatos/informesRepositorio';
import {
  contarPendientes,
  finalizarOperacion,
  listarOperacionesPendientes,
  marcarColaComoVencida,
  marcarOperacionSincronizando,
  reprogramarOperacion,
} from '@/src/baseDatos/sincronizacionRepositorio';
import type { ColaSyncItem } from '@/src/tipos/dominio';
import type { CrearEventoPayload } from '@/src/tipos/api';
import { ErrorApi, esSesionVencida, obtenerMensajeDeError } from '@/src/utilidades/errores';

export interface ResultadoSincronizacion {
  enviados: number;
  errores: number;
  requiereReautenticacion: boolean;
  pendientes: number;
}

interface RespuestaLoteEvento {
  claveIdempotencia: string;
  resultado: 'Aceptada' | 'Duplicada' | 'Conflicto' | 'Error';
  detalle: string | null;
  idServidor: string | null;
  versionServidor: number | null;
}

interface OperacionAEnviar {
  claveIdempotencia: string;
  entidad: string;
  accion: string;
  entidadId: string;
  version: number | null;
  datos: unknown;
}

/** Intervalles de espera (en minutos) para reintentos fallidos: 30s, 2m, 5m, 15m, 30m. */
const INTERVALOS_REINTENTO_MIN = [0.5, 2, 5, 15, 30];

/**
 * Calcula la fecha y hora del próximo intento de sincronización usando backoff exponencial.
 * @param intentos - Cantidad de intentos ya realizados.
 * @returns Fecha ISO 8601 del próximo intento.
 */
function calcularProximoIntento(intentos: number): string {
  const indice = Math.min(intentos, INTERVALOS_REINTENTO_MIN.length - 1);
  const minutos = INTERVALOS_REINTENTO_MIN[indice];
  return new Date(Date.now() + minutos * 60_000).toISOString();
}

/**
 * Determina si un error es reintentable (red, error de servidor 5xx o rate limit 429).
 * @param error - Error a evaluar.
 * @returns true si se puede reintentar.
 */
function esReintentable(error: unknown): boolean {
  if (!(error instanceof ErrorApi)) {
    return false;
  }

  return error.status === 0 || error.status >= 500 || error.status === 429;
}

/**
 * Parsea el payload JSON de una operación de cola y lo valida como CrearEventoPayload.
 * @param payload - String JSON con los datos del evento.
 * @returns Payload validado.
 * @throws ErrorApi si faltan campos obligatorios.
 */
function payloadAEvento(payload: string): CrearEventoPayload {
  const datos = JSON.parse(payload) as CrearEventoPayload;
  if (!datos.campanaPotreroId || !datos.tipoEventoId || !datos.fecha) {
    throw new ErrorApi(
      400,
      'Datos incompletos',
      'El informe tiene datos incompletos y no se pudo enviar.',
    );
  }

  return datos;
}

/**
 * Envía un evento a ApiSiga según el modo de sincronización configurado.
 * - 'direct': crea el evento individualmente vía POST /api/v1/eventos.
 * - 'batch': lo envía en lote vía POST /api/v1/sincronizacion.
 * @param token - Token de autenticación.
 * @param operacion - Operación de la cola de sincronización.
 * @param datos - Datos del evento a enviar.
 * @returns Resultado del envío en el servidor.
 */
async function enviarEvento(
  token: string,
  operacion: ColaSyncItem,
  datos: CrearEventoPayload,
): Promise<RespuestaLoteEvento> {
  if (MODO_SINCRONIZACION === 'direct') {
    const evento = await registrarEvento(token, datos);
    return {
      claveIdempotencia: operacion.claveIdempotencia,
      resultado: 'Aceptada',
      detalle: null,
      idServidor: evento.id,
      versionServidor: evento.version,
    };
  }

  const operacionApi: OperacionAEnviar = {
    claveIdempotencia: operacion.claveIdempotencia,
    entidad: 'evento',
    accion: 'Crear',
    entidadId: operacion.entidadId,
    version: null,
    datos,
  };

  const resultados = await enviarApi<RespuestaLoteEvento[]>(
    '/api/v1/sincronizacion',
    { operaciones: [operacionApi] },
    token,
  );

  const resultado = resultados.find(
    (item) => item.claveIdempotencia === operacion.claveIdempotencia,
  );

  if (!resultado) {
    throw new ErrorApi(
      500,
      'Respuesta incompleta',
      'El servidor no confirmó el informe. Intentá nuevamente.',
    );
  }

  return resultado;
}

/**
 * Sincroniza las fotografías pendientes de un informe con ApiSiga.
 * Cada foto se sube individualmente y se marca su estado localmente.
 * @param token - Token de autenticación.
 * @param informeId - ID del informe.
 */
async function sincronizarFotos(
  token: string,
  informeId: string,
): Promise<void> {
  const informe = await obtenerInforme(informeId);
  if (!informe) {
    return;
  }

  let fotosSincronizadas = 0;

  for (const foto of informe.fotos) {
    if (foto.estadoSync === 'SINCRONIZADO') {
      fotosSincronizadas += 1;
      continue;
    }

    await actualizarEstadoFoto(foto.id, 'SINCRONIZANDO', null);

    try {
      const respuesta = (await subirFotografia(
        token,
        informe.serverId ?? informeId,
        {
          uri: foto.uriLocal,
          nombre: `${foto.id}.jpg`,
          mime: foto.mime || 'image/jpeg',
          fechaCaptura: foto.fechaCaptura,
          latitud: foto.latitud,
          longitud: foto.longitud,
          id: foto.id,
        },
      )) as { id?: string };

      await marcarFotoSincronizada(
        foto.id,
        respuesta?.id ?? foto.serverId ?? foto.id,
      );
      fotosSincronizadas += 1;
    } catch (error) {
      console.warn('[sincronizacion][fotos] fallo al subir', foto.id, error);
      await actualizarEstadoFoto(
        foto.id,
        esSesionVencida(error) ? 'PENDIENTE' : 'ERROR',
        obtenerMensajeDeError(error),
      );
      throw error;
    }
  }

  await actualizarEstadoInforme(informeId, {
    estadoSync: 'SINCRONIZADO',
    error: null,
    versionServidor: informe.versionServidor,
    fotosSincronizadas: fotosSincronizadas,
  });
}

/**
 * Procesa una operación individual de la cola de sincronización:
 * la envía a ApiSiga, actualiza el estado del informe y sincroniza sus fotos.
 * @param token - Token de autenticación.
 * @param operacion - Operación de la cola.
 * @returns 'ok' si se sincronizó correctamente, 'error' si falló.
 */
async function procesarOperacion(
  token: string,
  operacion: ColaSyncItem,
): Promise<'ok' | 'error'> {
  await marcarOperacionSincronizando(operacion.claveIdempotencia);

  try {
    const datos = payloadAEvento(operacion.payload);
    const respuesta = await enviarEvento(token, operacion, datos);

    if (
      respuesta.resultado === 'Aceptada' ||
      respuesta.resultado === 'Duplicada'
    ) {
      await actualizarEstadoInforme(operacion.entidadId, {
        estadoSync: 'SINCRONIZANDO',
        error: null,
        serverId: respuesta.idServidor ?? operacion.entidadId,
        versionServidor: respuesta.versionServidor,
      });

      await finalizarOperacion({
        claveIdempotencia: operacion.claveIdempotencia,
        estado: 'SINCRONIZADO',
        servidorId: respuesta.idServidor ?? operacion.entidadId,
      });

      await sincronizarFotos(token, operacion.entidadId);
      await registrarRegistroSincronizacion({
        claveIdempotencia: operacion.claveIdempotencia,
        entidad: operacion.entidad,
        entidadId: operacion.entidadId,
        resultado: respuesta.resultado,
        detalle: respuesta.detalle,
      });

      return 'ok';
    }

    const estado = respuesta.resultado === 'Conflicto' ? 'CONFLICTO' : 'ERROR';
    const detalle = respuesta.detalle ?? 'El servidor rechazó el informe.';

    await actualizarEstadoInforme(operacion.entidadId, {
      estadoSync: estado,
      error: detalle,
      serverId: respuesta.idServidor,
    });
    await finalizarOperacion({
      claveIdempotencia: operacion.claveIdempotencia,
      estado,
      servidorId: respuesta.idServidor,
      error: detalle,
    });
    await registrarRegistroSincronizacion({
      claveIdempotencia: operacion.claveIdempotencia,
      entidad: operacion.entidad,
      entidadId: operacion.entidadId,
      resultado: respuesta.resultado,
      detalle,
    });

    return 'error';
  } catch (error) {
    console.warn('[sincronizacion] fallo al procesar', operacion.claveIdempotencia, error);
    if (esSesionVencida(error)) {
      await marcarColaComoVencida();
      await actualizarEstadoInforme(operacion.entidadId, {
        estadoSync: 'PENDIENTE',
        error: 'La sesión venció. Iniciá sesión para sincronizar.',
      });
      throw error;
    }

    const mensaje = obtenerMensajeDeError(error);

    if (esReintentable(error)) {
      await reprogramarOperacion({
        claveIdempotencia: operacion.claveIdempotencia,
        error: mensaje,
        proximoIntento: calcularProximoIntento(operacion.intentos),
      });
      await actualizarEstadoInforme(operacion.entidadId, {
        estadoSync: 'PENDIENTE',
        error: mensaje,
      });
    } else {
      await finalizarOperacion({
        claveIdempotencia: operacion.claveIdempotencia,
        estado: 'ERROR',
        error: mensaje,
      });
      await actualizarEstadoInforme(operacion.entidadId, {
        estadoSync: 'ERROR',
        error: mensaje,
      });
    }

    await registrarRegistroSincronizacion({
      claveIdempotencia: operacion.claveIdempotencia,
      entidad: operacion.entidad,
      entidadId: operacion.entidadId,
      resultado: 'Error',
      detalle: mensaje,
    });

    return 'error';
  }
}

/**
 * Sincroniza todas las operaciones pendientes de la cola con ApiSiga.
 * Procesa cada operación en orden y detiene todo si la sesión vence.
 * @param token - Token de autenticación.
 * @returns Resultado con contadores de enviados, errores, pendientes y si se requiere reautenticación.
 */
export async function sincronizarTodo(
  token: string,
): Promise<ResultadoSincronizacion> {
  const operaciones = await listarOperacionesPendientes();
  console.log(
    '[sincronizacion] operaciones elegibles:',
    operaciones.length,
    operaciones.map((item) => ({
      clave: item.claveIdempotencia,
      estado: item.estado,
      proximoIntento: item.proximoIntento,
      error: item.ultimoError,
    })),
  );
  let enviados = 0;
  let errores = 0;
  let requiereReautenticacion = false;

  for (const operacion of operaciones) {
    try {
      const resultado = await procesarOperacion(token, operacion);
      if (resultado === 'ok') {
        enviados += 1;
      } else {
        errores += 1;
      }
    } catch (error) {
      if (esSesionVencida(error)) {
        requiereReautenticacion = true;
        break;
      }

      errores += 1;
    }
  }

  const pendientes = await contarPendientes();

  return {
    enviados,
    errores,
    requiereReautenticacion,
    pendientes,
  };
}

/**
 * Marca como pendiente todas las operaciones de un informe que estén en ERROR,
 * CONFLICTO o PENDIENTE, para permitir un reintento manual.
 * @param entidadId - ID del informe (entidad) a reactivar.
 */
export async function reintentarInforme(entidadId: string): Promise<void> {
  const db = (await import('@/src/baseDatos/database')).obtenerBaseDeDatos();
  await db.runAsync(
    `UPDATE sync_cola SET estado = 'PENDIENTE', proximo_intento = NULL,
       ultimo_error = NULL, actualizado_en = ?
     WHERE entidad_id = ? AND estado IN ('ERROR', 'CONFLICTO', 'PENDIENTE')`,
    new Date().toISOString(),
    entidadId,
  );
}

