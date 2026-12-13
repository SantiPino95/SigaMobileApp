import { create } from 'zustand';

import { contarPendientes, liberarReintentos } from '@/src/baseDatos/sincronizacionRepositorio';
import { sincronizarTodo } from '@/src/sincronizacion/motorSincronizacion';
import { obtenerMensajeDeError } from '@/src/utilidades/errores';

import { useTiendaSesion } from '@/src/tiendas/sesionTienda';
import { useTiendaRed } from '@/src/tiendas/redTienda';

interface TiendaSincronizacion {
  sincronizando: boolean;
  pendientes: number;
  ultimoResultado: string | null;
  ultimaSincronizacion: string | null;
  requiereReautenticacion: boolean;
  actualizarPendientes: () => Promise<void>;
  sincronizar: (motivo?: string) => Promise<void>;
  limpiarResultado: () => void;
}

let sincronizacionEnCurso = false;

/**
 * Store de Zustand que gestiona el estado de sincronización con ApiSiga.
 * Permite iniciar sincronizaciones manuales o automáticas, consultar la cantidad
 * de informes pendientes y mostrar el resultado de la última sincronización.
 */
export const useTiendaSincronizacion = create<TiendaSincronizacion>((set, get) => ({
  sincronizando: false,
  pendientes: 0,
  ultimoResultado: null,
  ultimaSincronizacion: null,
  requiereReautenticacion: false,

  /**
   * Consulta la base de datos local y actualiza el contador de informes pendientes
     de sincronizar.
   */
  actualizarPendientes: async () => {
    try {
      const pendientes = await contarPendientes();
      set({ pendientes });
    } catch {
      set({ pendientes: 0 });
    }
  },

  /**
   * Ejecuta la sincronización de todos los informes pendientes con ApiSiga.
   * Si ya hay una en curso, no inicia otra.
   * @param motivo - Motivo de la sincronización ('manual', 'reintento', 'apertura', 'primer-plano', 'informe').
   */
  sincronizar: async (motivo = 'manual') => {
    if (sincronizacionEnCurso) {
      set({ ultimoResultado: 'Ya hay una sincronización en curso.' });
      return;
    }

    const token = useTiendaSesion.getState().token;
    const red = useTiendaRed.getState();
    const conectado = red.conectado && red.internetAlcanzable !== false;
    console.log('[sincronizacion] disparo', motivo, 'token:', !!token, 'red:', conectado);

    if (!token || !conectado) {
      await get().actualizarPendientes();
      return;
    }

    sincronizacionEnCurso = true;
    set({ sincronizando: true, ultimoResultado: null });

    try {
      if (motivo === 'manual' || motivo === 'reintento') {
        await liberarReintentos();
      }
      const resultado = await sincronizarTodo(token);

      if (resultado.requiereReautenticacion) {
        set({
          requiereReautenticacion: true,
          ultimoResultado:
            'La sesión venció. Iniciá sesión para seguir sincronizando.',
        });
      } else if (motivo === 'manual') {
        set({
          ultimoResultado:
            resultado.enviados > 0
              ? `Se sincronizaron ${resultado.enviados} informe(s).`
              : resultado.pendientes > 0
                ? `Quedan ${resultado.pendientes} informe(s) pendientes.`
                : 'Todo está sincronizado.',
          ultimaSincronizacion: new Date().toISOString(),
        });
      } else {
        set({ ultimaSincronizacion: new Date().toISOString() });
      }
    } catch (error) {
      console.warn('[sincronizacion] error general', error);
      set({ ultimoResultado: obtenerMensajeDeError(error) });
    } finally {
      sincronizacionEnCurso = false;
      set({ sincronizando: false });
      await get().actualizarPendientes();
    }
  },

  /**
   * Limpia el mensaje de resultado de la última sincronización.
   */
  limpiarResultado: () => set({ ultimoResultado: null }),
}));
