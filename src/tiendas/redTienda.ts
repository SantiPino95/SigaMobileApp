import NetInfo from '@react-native-community/netinfo';
import { create } from 'zustand';

interface TiendaRed {
  conectado: boolean;
  internetAlcanzable: boolean | null;
  actualizarEstado: () => Promise<void>;
}

let observadorRed: (() => void) | null = null;

/**
 * Store de Zustand que gestiona el estado de conectividad de red del dispositivo.
 * Utiliza NetInfo de React Native para detectar si hay conexión a internet.
 */
export const useTiendaRed = create<TiendaRed>((set) => ({
  conectado: true,
  internetAlcanzable: null,

  /**
   * Consulta el estado actual de la red y lo guarda en el store.
   */
  actualizarEstado: async () => {
    const estado = await NetInfo.fetch();
    set({
      conectado: estado.isConnected ?? false,
      internetAlcanzable: estado.isInternetReachable,
    });
  },
}));

/**
 * Inicia la observación de cambios en la conectividad de red.
 * Retorna una función para detener la observación.
 */
export function iniciarObservadorRed(): () => void {
  if (observadorRed) {
    return observadorRed;
  }

  const cancelar = NetInfo.addEventListener((estado) => {
    useTiendaRed.setState({
      conectado: estado.isConnected ?? false,
      internetAlcanzable: estado.isInternetReachable,
    });
  });

  observadorRed = cancelar;
  return cancelar;
}

/**
 * Detiene la observación de cambios de red.
 */
export function detenerObservadorRed(): void {
  if (observadorRed) {
    observadorRed();
    observadorRed = null;
  }
}

/**
 * Hook que indica si el dispositivo tiene conexión a internet.
 * @returns true si está conectado y el internet es alcanzable.
 */
export function useEstaConectado(): boolean {
  const conectado = useTiendaRed((state) => state.conectado);
  const internetAlcanzable = useTiendaRed(
    (state) => state.internetAlcanzable,
  );
  return conectado && internetAlcanzable !== false;
}
