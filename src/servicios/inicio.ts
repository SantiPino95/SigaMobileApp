import {
  listarCampanas,
  listarEstablecimientos,
  listarPotreros,
  listarTiposEvento,
  listarTiposTarea,
} from '@/src/conexion/catalogos';
import { guardarCatalogo } from '@/src/baseDatos/catalogosRepositorio';
import { escribirMetadato, leerMetadato } from '@/src/baseDatos/metadatos';
import type { Campana, UsuarioSesion } from '@/src/tipos/api';

/**
 * Filtra las campañas según el alcance del usuario. Si el usuario es operario de campo,
 * solo se muestran las campañas que tengan potreros en sus establecimientos asignados.
 * @param campanas - Lista de campañas descargadas de la API.
 * @param usuario - Usuario autenticado.
 * @returns Campañas filtradas por alcance.
 */
function filtrarCampanasPorAlcance(
  campanas: Campana[],
  usuario: UsuarioSesion,
): Campana[] {
  if (usuario.rol !== 'OperarioCampo') {
    return campanas;
  }

  const permitidos = new Set(usuario.establecimientoIds);
  if (permitidos.size === 0) {
    return campanas;
  }

  return campanas
    .map((campana) => ({
      ...campana,
      potreros: campana.potreros.filter((potrero) =>
        potrero.establecimientoId
          ? permitidos.has(potrero.establecimientoId)
          : true,
      ),
    }))
    .filter((campana) => campana.potreros.length > 0);
}

/**
 * Descarga todos los catálogos de ApiSiga (campañas, potreros, establecimientos,
 * tipos de evento y tipos de tarea) y los guarda en la base de datos local.
 * También registra metadata del usuario y fecha de descarga.
 * @param token - Token de autenticación.
 * @param usuario - Datos del usuario en sesión.
 */
export async function descargarCatalogos(
  token: string,
  usuario: UsuarioSesion,
): Promise<void> {
  const empresaId = usuario.empresaId;

  const [campanasCrudas, potreros, establecimientos, tiposEvento, tiposTarea] =
    await Promise.all([
      listarCampanas(token, empresaId),
      listarPotreros(token, empresaId),
      listarEstablecimientos(token, empresaId),
      listarTiposEvento(token, empresaId),
      listarTiposTarea(token, empresaId),
    ]);

  const campanasConEstablecimiento = campanasCrudas.map((campana) => ({
    ...campana,
    potreros: campana.potreros.map((potrero) => {
      const potreroLocal = potreros.find((item) => item.id === potrero.potreroId);
      return {
        ...potrero,
        establecimientoId: potreroLocal?.establecimientoId ?? null,
      };
    }),
  }));

  await guardarCatalogo({
    campanas: filtrarCampanasPorAlcance(campanasConEstablecimiento, usuario),
    potreros,
    establecimientos,
    tiposEvento,
    tiposTarea,
  });

  await escribirMetadato('inicio_usuario_id', usuario.id);
  await escribirMetadato('inicio_utc', new Date().toISOString());
}

/**
 * Verifica si es necesario descargar los catálogos para un usuario
 * (cuando cambia de usuario o es la primera vez).
 * @param usuarioId - ID del usuario.
 * @returns true si se necesita descargar catálogos.
 */
export async function esNecesarioInicio(
  usuarioId: string,
): Promise<boolean> {
  const idGuardado = await leerMetadato('inicio_usuario_id');
  return idGuardado !== usuarioId;
}

/**
 * Verifica si ya existen catálogos descargados previamente en el dispositivo.
 * @returns true si hay catálogos guardados.
 */
export async function yaHayCatalogos(): Promise<boolean> {
  return (await leerMetadato('inicio_utc')) !== null;
}

