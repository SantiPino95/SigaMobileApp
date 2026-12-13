import { obtenerBaseDeDatos } from '@/src/baseDatos/database';
import type {
  Campana,
  CampanaPotrero,
  Establecimiento,
  Potrero,
  TipoEvento,
  TipoTarea,
} from '@/src/tipos/api';

interface FilaCampana {
  id: string;
  empresa_id: string;
  nombre: string;
  cultivo_nombre: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  estado: string;
  version: number;
}

interface FilaPotrero {
  id: string;
  empresa_id: string;
  establecimiento_id: string;
  nombre: string;
  activo: number;
  version: number;
}

interface FilaEstablecimiento {
  id: string;
  empresa_id: string;
  nombre: string;
  ubicacion: string | null;
  activo: number;
  version: number;
}

interface FilaTipo {
  id: string;
  empresa_id: string;
  nombre: string;
  activo: number;
  version: number;
}

function mapearCampana(fila: FilaCampana): Campana {
  return {
    id: fila.id,
    empresaId: fila.empresa_id,
    nombre: fila.nombre,
    cultivoId: '',
    cultivoNombre: fila.cultivo_nombre ?? '',
    fechaInicio: fila.fecha_inicio ?? '',
    fechaFin: fila.fecha_fin,
    estado: fila.estado as Campana['estado'],
    fechaCreacion: '',
    version: fila.version,
    potreros: [],
  };
}

/**
 * Guarda en SQLite los catálogos descargados de ApiSiga (campañas, potreros,
 * establecimientos, tipos de evento y tipos de tarea). Reemplaza todos los datos
 * previos en una transacción atómica.
 * @param params - Objeto con los arreglos de cada catálogo.
 */
export async function guardarCatalogo(params: {
  campanas: Campana[];
  potreros: Potrero[];
  establecimientos: Establecimiento[];
  tiposEvento: TipoEvento[];
  tiposTarea: TipoTarea[];
}): Promise<void> {
  const db = obtenerBaseDeDatos();

  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM campanas');
    await db.execAsync('DELETE FROM campana_potreros');
    await db.execAsync('DELETE FROM potreros');
    await db.execAsync('DELETE FROM establecimientos');
    await db.execAsync('DELETE FROM tipos_evento');
    await db.execAsync('DELETE FROM tipos_tarea');

    for (const campana of params.campanas) {
      await db.runAsync(
        `INSERT INTO campanas (id, empresa_id, nombre, cultivo_nombre, fecha_inicio, fecha_fin, estado, version, creado_en)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        campana.id,
        campana.empresaId,
        campana.nombre,
        campana.cultivoNombre || null,
        campana.fechaInicio || null,
        campana.fechaFin,
        campana.estado,
        campana.version,
        campana.fechaCreacion || null,
      );

      for (const potrero of campana.potreros) {
        await db.runAsync(
          `INSERT OR REPLACE INTO campana_potreros
           (id, campana_id, potrero_id, potrero_nombre, establecimiento_id, fecha_inicio, fecha_fin, estado, version)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          potrero.id,
          campana.id,
          potrero.potreroId,
          potrero.potreroNombre,
          potrero.establecimientoId ?? null,
          potrero.fechaInicio || null,
          potrero.fechaFin,
          potrero.estado,
          potrero.version,
        );
      }
    }

    for (const potrero of params.potreros) {
      await db.runAsync(
        `INSERT OR REPLACE INTO potreros (id, empresa_id, establecimiento_id, nombre, activo, version)
         VALUES (?, ?, ?, ?, ?, ?)`,
        potrero.id,
        potrero.empresaId,
        potrero.establecimientoId,
        potrero.nombre,
        potrero.activo ? 1 : 0,
        potrero.version,
      );
    }

    for (const establecimiento of params.establecimientos) {
      await db.runAsync(
        `INSERT OR REPLACE INTO establecimientos (id, empresa_id, nombre, ubicacion, activo, version)
         VALUES (?, ?, ?, ?, ?, ?)`,
        establecimiento.id,
        establecimiento.empresaId,
        establecimiento.nombre,
        establecimiento.ubicacion ?? null,
        establecimiento.activo ? 1 : 0,
        establecimiento.version,
      );
    }

    for (const tipo of params.tiposEvento) {
      await db.runAsync(
        `INSERT OR REPLACE INTO tipos_evento (id, empresa_id, nombre, activo, version)
         VALUES (?, ?, ?, ?, ?)`,
        tipo.id,
        tipo.empresaId,
        tipo.nombre,
        tipo.activo ? 1 : 0,
        tipo.version,
      );
    }

    for (const tipo of params.tiposTarea) {
      await db.runAsync(
        `INSERT OR REPLACE INTO tipos_tarea (id, empresa_id, nombre, activo, version)
         VALUES (?, ?, ?, ?, ?)`,
        tipo.id,
        tipo.empresaId,
        tipo.nombre,
        tipo.activo ? 1 : 0,
        tipo.version,
      );
    }
  });
}

/**
 * Obtiene todas las campañas almacenadas localmente, con sus potreros asociados.
 * @returns Arreglo de campañas.
 */
export async function obtenerCampanas(): Promise<Campana[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaCampana>(
    'SELECT * FROM campanas ORDER BY fecha_inicio DESC, nombre ASC',
  );

  const potreros = await obtenerCampanaPotreros();
  return filas.map((fila) => ({
    ...mapearCampana(fila),
    potreros: potreros.filter((potrero) => potrero.campanaId === fila.id),
  }));
}

/**
 * Obtiene todas las relaciones campaña-potrero almacenadas localmente.
 * @returns Arreglo de objetos CampanaPotrero.
 */
export async function obtenerCampanaPotreros(): Promise<CampanaPotrero[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<{
    id: string;
    campana_id: string;
    potrero_id: string;
    potrero_nombre: string;
    establecimiento_id: string | null;
    fecha_inicio: string | null;
    fecha_fin: string | null;
    estado: string;
    version: number;
  }>('SELECT * FROM campana_potreros');

  return filas.map((fila) => ({
    id: fila.id,
    campanaId: fila.campana_id,
    potreroId: fila.potrero_id,
    potreroNombre: fila.potrero_nombre,
    fechaInicio: fila.fecha_inicio ?? '',
    fechaFin: fila.fecha_fin,
    estado: fila.estado as CampanaPotrero['estado'],
    version: fila.version,
    establecimientoId: fila.establecimiento_id,
  }));
}

/**
 * Obtiene todos los potreros almacenados localmente.
 * @returns Arreglo de potreros.
 */
export async function obtenerPotreros(): Promise<Potrero[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaPotrero>(
    'SELECT * FROM potreros ORDER BY nombre ASC',
  );

  return filas.map((fila) => ({
    id: fila.id,
    empresaId: fila.empresa_id,
    establecimientoId: fila.establecimiento_id,
    establecimientoNombre: '',
    nombre: fila.nombre,
    superficieHa: null,
    limites: null,
    activo: fila.activo === 1,
    fechaCreacion: '',
    version: fila.version,
  }));
}

/**
 * Obtiene todos los establecimientos almacenados localmente.
 * @returns Arreglo de establecimientos.
 */
export async function obtenerEstablecimientos(): Promise<Establecimiento[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaEstablecimiento>(
    'SELECT * FROM establecimientos ORDER BY nombre ASC',
  );

  return filas.map((fila) => ({
    id: fila.id,
    empresaId: fila.empresa_id,
    empresaNombre: '',
    nombre: fila.nombre,
    ubicacion: fila.ubicacion,
    responsables: null,
    superficieHa: null,
    activo: fila.activo === 1,
    fechaCreacion: '',
    version: fila.version,
  }));
}

/**
 * Obtiene los tipos de evento activos almacenados localmente.
 * @returns Arreglo de tipos de evento.
 */
export async function obtenerTiposEvento(): Promise<TipoEvento[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaTipo>(
    "SELECT * FROM tipos_evento WHERE activo = 1 ORDER BY nombre ASC",
  );

  return filas.map((fila) => ({
    id: fila.id,
    empresaId: fila.empresa_id,
    nombre: fila.nombre,
    activo: fila.activo === 1,
    version: fila.version,
  }));
}

/**
 * Obtiene los tipos de tarea activos almacenados localmente.
 * @returns Arreglo de tipos de tarea.
 */
export async function obtenerTiposTarea(): Promise<TipoTarea[]> {
  const filas = await obtenerBaseDeDatos().getAllAsync<FilaTipo>(
    "SELECT * FROM tipos_tarea WHERE activo = 1 ORDER BY nombre ASC",
  );

  return filas.map((fila) => ({
    id: fila.id,
    empresaId: fila.empresa_id,
    nombre: fila.nombre,
    activo: fila.activo === 1,
    version: fila.version,
  }));
}

