/**
 * Esquema SQL de la base de datos local SQLite.
 *
 * Tablas:
 * - app_meta: metadatos de la app (último bootstrap, usuario, etc.)
 * - campanas, campana_potreros, potreros, establecimientos, tipos_evento, tipos_tarea:
 *   catálogos descargados de ApiSiga.
 * - local_informes: informes registrados localmente (offline-first).
 * - local_fotos: fotografías asociadas a informes.
 * - sync_cola: cola de operaciones pendientes de sincronizar con ApiSiga.
 * - sync_log: historial de resultados de sincronización.
 */
export const ESQUEMA_SQL = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS app_meta (
  clave TEXT PRIMARY KEY,
  valor TEXT
);

CREATE TABLE IF NOT EXISTS campanas (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL,
  nombre TEXT NOT NULL,
  cultivo_nombre TEXT,
  fecha_inicio TEXT,
  fecha_fin TEXT,
  estado TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  creado_en TEXT
);

CREATE TABLE IF NOT EXISTS campana_potreros (
  id TEXT PRIMARY KEY,
  campana_id TEXT NOT NULL,
  potrero_id TEXT NOT NULL,
  potrero_nombre TEXT NOT NULL,
  establecimiento_id TEXT,
  fecha_inicio TEXT,
  fecha_fin TEXT,
  estado TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS potreros (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL,
  establecimiento_id TEXT NOT NULL,
  nombre TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS establecimientos (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL,
  nombre TEXT NOT NULL,
  ubicacion TEXT,
  activo INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS tipos_evento (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL,
  nombre TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS tipos_tarea (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL,
  nombre TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS local_informes (
  id TEXT PRIMARY KEY,
  server_id TEXT,
  usuario_id TEXT NOT NULL,
  empresa_id TEXT,
  campana_potrero_id TEXT NOT NULL,
  potrero_nombre TEXT NOT NULL,
  tipo_evento_id TEXT NOT NULL,
  tipo_evento_nombre TEXT NOT NULL,
  fecha TEXT NOT NULL,
  descripcion TEXT,
  ubicacion TEXT,
  latitud REAL,
  longitud REAL,
  estado_sync TEXT NOT NULL,
  error TEXT,
  version_servidor INTEGER,
  fotos_total INTEGER NOT NULL DEFAULT 0,
  fotos_sincronizadas INTEGER NOT NULL DEFAULT 0,
  creado_en TEXT NOT NULL,
  actualizado_en TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS local_fotos (
  id TEXT PRIMARY KEY,
  informe_id TEXT NOT NULL,
  uri_local TEXT NOT NULL,
  mime TEXT NOT NULL,
  tamano INTEGER,
  hash TEXT,
  fecha_captura TEXT NOT NULL,
  latitud REAL,
  longitud REAL,
  estado_sync TEXT NOT NULL,
  server_id TEXT,
  error TEXT,
  creado_en TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_cola (
  clave_idempotencia TEXT PRIMARY KEY,
  entidad TEXT NOT NULL,
  accion TEXT NOT NULL,
  entidad_id TEXT NOT NULL,
  version INTEGER,
  payload TEXT NOT NULL,
  estado TEXT NOT NULL,
  intentos INTEGER NOT NULL DEFAULT 0,
  ultimo_error TEXT,
  proximo_intento TEXT,
  server_id TEXT,
  creado_en TEXT NOT NULL,
  actualizado_en TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clave_idempotencia TEXT,
  entidad TEXT NOT NULL,
  entidad_id TEXT NOT NULL,
  resultado TEXT NOT NULL,
  detalle TEXT,
  fecha TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_informes_usuario ON local_informes(usuario_id);
CREATE INDEX IF NOT EXISTS idx_informes_estado ON local_informes(estado_sync);
CREATE INDEX IF NOT EXISTS idx_fotos_informe ON local_fotos(informe_id);
CREATE INDEX IF NOT EXISTS idx_cola_estado ON sync_cola(estado, proximo_intento);
`;
