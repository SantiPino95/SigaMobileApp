/** Zona horaria usada para formatear fechas (Uruguay). */
const ZONA_HORARIA = 'America/Montevideo';
/** Locale usado para formatear fechas y números (español de Uruguay). */
const LOCALE = 'es-UY';

/**
 * Formatea una fecha u hora según las opciones dadas, usando la zona horaria y locale configurados.
 * @param valor - Fecha como string ISO o objeto Date.
 * @param opciones - Opciones de Intl.DateTimeFormat.
 * @returns Cadena formateada o '—' si la fecha es inválida.
 */
function formatearFecha(
  valor: string | Date,
  opciones: Intl.DateTimeFormatOptions,
): string {
  const fecha = typeof valor === 'string' ? new Date(valor) : valor;
  if (Number.isNaN(fecha.getTime())) {
    return '—';
  }

  try {
    return new Intl.DateTimeFormat(LOCALE, {
      timeZone: ZONA_HORARIA,
      ...opciones,
    }).format(fecha);
  } catch {
    return fecha.toLocaleString();
  }
}

/**
 * Formatea una fecha en formato corto (dd/mm/aaaa).
 * @param valor - Fecha como string ISO o objeto Date.
 * @returns Fecha formateada.
 */
export function formatoFecha(valor: string | Date): string {
  return formatearFecha(valor, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Formatea una fecha con hora (dd/mm/aaaa hh:mm).
 * @param valor - Fecha como string ISO o objeto Date.
 * @returns Fecha y hora formateadas.
 */
export function formatoFechaHora(valor: string | Date): string {
  return formatearFecha(valor, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formatea solo la hora (hh:mm).
 * @param valor - Fecha como string ISO o objeto Date.
 * @returns Hora formateada.
 */
export function formatoHora(valor: string | Date): string {
  return formatearFecha(valor, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Devuelve la fecha y hora actual en formato ISO 8601 (UTC).
 * @returns String ISO 8601.
 */
export function ahoraUtcIso(): string {
  return new Date().toISOString();
}

/**
 * Formatea coordenadas geográficas como texto.
 * @param latitud - Latitud (puede ser null).
 * @param longitud - Longitud (puede ser null).
 * @returns Cadena "lat, long" con 6 decimales, o 'Sin ubicación' si faltan datos.
 */
export function formatoCoordenadas(
  latitud: number | null | undefined,
  longitud: number | null | undefined,
): string {
  if (latitud == null || longitud == null) {
    return 'Sin ubicación';
  }

  return `${latitud.toFixed(6)}, ${longitud.toFixed(6)}`;
}

/**
 * Formatea una cantidad de bytes en unidades legibles (B, KB, MB).
 * @param bytes - Cantidad de bytes (puede ser null).
 * @returns Cadena con unidad, o '—' si no hay datos.
 */
export function formatoBytes(bytes: number | null | undefined): string {
  if (bytes == null || bytes <= 0) {
    return '—';
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
