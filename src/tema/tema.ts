import { Platform } from 'react-native';

/**
 * Paleta de colores de la app SIGA Campo (tons bosque/hoja para el tema de campo).
 */
export const colores = {
  forest: '#173d31',
  forestDeep: '#102d24',
  leaf: '#4f8a65',
  leafSoft: '#e8f0e9',
  lime: '#dceabc',
  limeSoft: '#f0f5e3',
  cream: '#f7f6f0',
  paper: '#ffffff',
  ink: '#1c2924',
  muted: '#62716b',
  line: '#dce2da',
  danger: '#a33a32',
  dangerSoft: '#fbeceb',
  warning: '#8a5a12',
  warningSoft: '#fbf2df',
  info: '#2c5d7a',
  infoSoft: '#e8f1f6',
  success: '#2f6b47',
  successSoft: '#e7f2ea',
  white: '#ffffff',
} as const;

/**
 * Espaciado estándar de la app (en píxeles lógicos).
 */
export const espaciado = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/**
 * Radios de borde para tarjetas, botones y otros componentes.
 */
export const bordes = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

/**
 * Tipografía de la app: tamaños, pesos, familias de fuente y colores por estilo.
 */
export const tipografia = {
  display: {
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700' as const,
    letterSpacing: -0.8,
    color: colores.ink,
  },
  title: {
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
    color: colores.ink,
  },
  heading: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700' as const,
    color: colores.ink,
  },
  body: {
    fontSize: 16,
    lineHeight: 23,
    color: colores.ink,
  },
  bodyMuted: {
    fontSize: 15,
    lineHeight: 22,
    color: colores.muted,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
    color: colores.muted,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
    textTransform: 'uppercase' as const,
    color: colores.muted,
  },
} as const;

/**
 * Sombras para componentes flotantes y tarjetas (iOS shadow + Android elevation).
 */
export const sombras = {
  card: Platform.select({
    ios: {
      shadowColor: '#102d24',
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
    },
    android: { elevation: 2 },
    default: {},
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#102d24',
      shadowOpacity: 0.18,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 6 },
    default: {},
  }),
} as const;
