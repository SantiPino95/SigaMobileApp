import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';

import { colores, bordes, sombras, espaciado, tipografia } from '@/src/tema';
import type { EstadoSync } from '@/src/tipos/api';

/**
 * Contenedor base de cada pantalla. Renderiza un ScrollView (opcional) con fondo
 * y padding consistentes.
 * @param children - Contenido de la pantalla.
 * @param conScroll - Si se envuelve en ScrollView (default true).
 * @param fondo - Tipo de fondo: 'cream', 'paper' o 'forest'.
 */
export function Pantalla({
  children,
  conScroll = true,
  fondo = 'cream',
}: {
  children: ReactNode;
  conScroll?: boolean;
  fondo?: 'cream' | 'paper' | 'forest';
}) {
  const contenido = (
    <View
      style={[
        estilos.pantalla,
        fondo === 'paper' && estilos.fondoPapel,
        fondo === 'forest' && estilos.fondoBosque,
      ]}
    >
      {children}
    </View>
  );

  return conScroll ? (
    <ScrollView
      style={estilos.scroll}
      contentContainerStyle={estilos.scrollContenido}
      keyboardShouldPersistTaps="handled"
    >
      {contenido}
    </ScrollView>
  ) : (
    contenido
  );
}

/**
 * Encabezado de página con título, subtítulo y acción opcional a la derecha.
 * @param titulo - Título principal.
 * @param subtitulo - Subtítulo opcional.
 * @param accion - Elemento interactivo opcional (ej. botón de ajustes).
 */
export function Encabezado({
  titulo,
  subtitulo,
  accion,
}: {
  titulo: string;
  subtitulo?: string;
  accion?: ReactNode;
}) {
  return (
    <View style={estilos.encabezado}>
      <View style={estilos.encabezadoTexto}>
        <Text style={tipografia.label}>SIGA · CAMPO</Text>
        <Text style={tipografia.display}>{titulo}</Text>
        {subtitulo ? (
          <Text style={[tipografia.bodyMuted, estilos.subtitulo]}>
            {subtitulo}
          </Text>
        ) : null}
      </View>
      {accion}
    </View>
  );
}

/**
 * Título de sección con acción opcional a la derecha (ej. "Ver todos").
 * @param children - Texto del título.
 * @param accion - Elemento interactivo opcional.
 */
export function TituloSeccion({
  children,
  accion,
}: {
  children: ReactNode;
  accion?: ReactNode;
}) {
  return (
    <View style={estilos.tituloSeccion}>
      <Text style={tipografia.heading}>{children}</Text>
      {accion}
    </View>
  );
}

/**
 * Tarjeta con borde, sombra y opcionalmente presionable.
 * @param children - Contenido de la tarjeta.
 * @param estilo - Estilos adicionales.
 * @param onPress - Si se provee, la tarjeta se vuelve presionable.
 */
export function Tarjeta({
  children,
  estilo,
  onPress,
}: {
  children: ReactNode;
  estilo?: object;
  onPress?: () => void;
}) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          estilos.tarjeta,
          estilos.tarjetaPresionable,
          pressed && estilos.presionado,
          estilo,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[estilos.tarjeta, estilo]}>{children}</View>;
}

/**
 * Tipo de variante visual del botón.
 */
type VarianteBoton = 'primario' | 'secundario' | 'fantasma' | 'peligro';

/**
 * Botón reutilizable con estados de carga, deshabilitado y variantes de color.
 * @param children - Texto o ícono del botón.
 * @param onPress - Acción al presionar.
 * @param variante - 'primario', 'secundario', 'fantasma' o 'peligro'.
 * @param deshabilitado - Si el botón está deshabilitado.
 * @param cargando - Si se muestra indicador de carga.
 * @param anchoCompleto - Si ocupa todo el ancho disponible.
 * @param estilo - Estilos adicionales.
 * @param textoEstilo - Estilos adicionales para el texto.
 */
export function Boton({
  children,
  onPress,
  variante = 'primario',
  deshabilitado = false,
  cargando = false,
  anchoCompleto = true,
  estilo,
  textoEstilo,
}: {
  children: ReactNode;
  onPress: () => void | Promise<void>;
  variante?: VarianteBoton;
  deshabilitado?: boolean;
  cargando?: boolean;
  anchoCompleto?: boolean;
  estilo?: object;
  textoEstilo?: object;
}) {
  const estiloVariante = {
    primario: estilos.botonPrimario,
    secundario: estilos.botonSecundario,
    fantasma: estilos.botonFantasma,
    peligro: estilos.botonPeligro,
  }[variante];

  const textoVariante = {
    primario: estilos.textoBotonPrimario,
    secundario: estilos.textoBotonSecundario,
    fantasma: estilos.textoBotonFantasma,
    peligro: estilos.textoBotonPeligro,
  }[variante];

  return (
    <Pressable
      onPress={() => {
        if (!deshabilitado && !cargando) {
          void onPress();
        }
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled: deshabilitado || cargando }}
      style={({ pressed }) => [
        estilos.boton,
        estiloVariante,
        anchoCompleto && estilos.botonAnchoCompleto,
        (deshabilitado || cargando) && estilos.botonDeshabilitado,
        pressed && estilos.presionado,
        estilo,
      ]}
    >
      {cargando ? (
        <ActivityIndicator
          color={variante === 'primario' ? colores.white : colores.forest}
          size="small"
        />
      ) : (
        <Text style={[estilos.textoBoton, textoVariante, textoEstilo]}>
          {children}
        </Text>
      )}
    </Pressable>
  );
}

/**
 * Campo de texto con etiqueta, placeholder y opciones de teclado.
 * @param etiqueta - Etiqueta del campo.
 * @param valor - Valor actual del campo.
 * @param onChange - Callback al cambiar el texto.
 * @param placeholder - Texto de marcador de posición.
 * @param secure - Si oculta el texto (contraseña).
 * @param teclado - Tipo de teclado.
 * @param multiline - Si permite múltiples líneas.
 * @param maxLength - Longitud máxima.
 * @param autoCapitalize - Tipo de autocorrección de mayúsculas.
 */
export function CampoTexto({
  etiqueta,
  valor,
  onChange,
  placeholder,
  secure = false,
  teclado = 'default',
  multiline = false,
  maxLength,
  autoCapitalize = 'none',
}: {
  etiqueta: string;
  valor: string;
  onChange: (valor: string) => void;
  placeholder?: string;
  secure?: boolean;
  teclado?: KeyboardTypeOptions;
  multiline?: boolean;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  return (
    <View style={estilos.campo}>
      <Text style={[tipografia.label, estilos.etiquetaCampo]}>{etiqueta}</Text>
      <TextInput
        style={[
          estilos.input,
          multiline && estilos.inputMultiline,
        ]}
        value={valor}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colores.muted}
        secureTextEntry={secure}
        keyboardType={teclado}
        multiline={multiline}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
      />
    </View>
  );
}

/**
 * Etiquetas legibles para cada estado de sincronización.
 */
const ETIQUETAS_SINCRONIZACION: Record<EstadoSync, string> = {
  PENDIENTE: 'Pendiente',
  SINCRONIZANDO: 'Enviando',
  SINCRONIZADO: 'Sincronizado',
  ERROR: 'Con error',
  CONFLICTO: 'Conflicto',
};

/**
 * Badge que muestra visualmente el estado de sincronización de un informe o foto.
 * @param estado - Estado de sincronización.
 */
export function BadgeSincronizacion({ estado }: { estado: EstadoSync }) {
  return (
    <View
      style={[
        estilos.badge,
        estado === 'SINCRONIZADO' && estilos.badgeOk,
        estado === 'PENDIENTE' && estilos.badgePendiente,
        estado === 'SINCRONIZANDO' && estilos.badgeEnCurso,
        estado === 'ERROR' && estilos.badgeError,
        estado === 'CONFLICTO' && estilos.badgeConflicto,
      ]}
    >
      <Text
        style={[
          estilos.textoBadge,
          estado === 'SINCRONIZADO' && estilos.textoBadgeOk,
          estado === 'PENDIENTE' && estilos.textoBadgePendiente,
          estado === 'SINCRONIZANDO' && estilos.textoBadgeEnCurso,
          estado === 'ERROR' && estilos.textoBadgeError,
          estado === 'CONFLICTO' && estilos.textoBadgeConflicto,
        ]}
      >
        {ETIQUETAS_SINCRONIZACION[estado]}
      </Text>
    </View>
  );
}

/**
 * Mensaje de aviso con código de color según el tipo (info, error, advertencia, ok).
 * @param children - Contenido del aviso.
 * @param tipo - Tipo de aviso.
 */
export function Aviso({
  children,
  tipo = 'info',
}: {
  children: ReactNode;
  tipo?: 'info' | 'error' | 'advertencia' | 'ok';
}) {
  const fondo = {
    info: colores.infoSoft,
    error: colores.dangerSoft,
    advertencia: colores.warningSoft,
    ok: colores.successSoft,
  }[tipo];

  const color = {
    info: colores.info,
    error: colores.danger,
    advertencia: colores.warning,
    ok: colores.success,
  }[tipo];

  return (
    <View style={[estilos.aviso, { backgroundColor: fondo }]}>
      <Text style={[tipografia.bodyMuted, { color }]}>{children}</Text>
    </View>
  );
}

/**
 * Pantalla vacía con título y detalle opcional, centrado.
 * @param titulo - Título principal.
 * @param detalle - Texto de detalle opcional.
 */
export function Vacio({
  titulo,
  detalle,
}: {
  titulo: string;
  detalle?: string;
}) {
  return (
    <View style={estilos.vacio}>
      <Text style={tipografia.heading}>{titulo}</Text>
      {detalle ? (
        <Text style={[tipografia.bodyMuted, estilos.vacioDetalle]}>
          {detalle}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Fila con etiqueta y valor para mostrar datos (usa en pantallas de detalle).
 * @param etiqueta - Etiqueta del dato.
 * @param valor - Valor del dato.
 */
export function FilaDato({
  etiqueta,
  valor,
}: {
  etiqueta: string;
  valor: string;
}) {
  return (
    <View style={estilos.filaDato}>
      <Text style={tipografia.label}>{etiqueta}</Text>
      <Text style={[tipografia.body, estilos.valorDato]}>{valor}</Text>
    </View>
  );
}

/**
 * Línea divisoria horizontal entre secciones.
 */
export function Separador() {
  return <View style={estilos.separador} />;
}

const estilos = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colores.cream },
  scrollContenido: { flexGrow: 1 },
  pantalla: {
    flex: 1,
    backgroundColor: colores.cream,
    paddingHorizontal: espaciado.xl,
    paddingTop: espaciado.xl,
    paddingBottom: espaciado.xxxl,
  },
  fondoPapel: { backgroundColor: colores.paper },
  fondoBosque: { backgroundColor: colores.forest },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: espaciado.xl,
    gap: espaciado.md,
  },
  encabezadoTexto: { flex: 1 },
  subtitulo: { marginTop: espaciado.xs },
  tituloSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: espaciado.xl,
    marginBottom: espaciado.md,
  },
  tarjeta: {
    backgroundColor: colores.paper,
    borderRadius: bordes.lg,
    borderWidth: 1,
    borderColor: colores.line,
    padding: espaciado.lg,
    ...sombras.card,
  },
  tarjetaPresionable: { marginBottom: espaciado.md },
  presionado: { opacity: 0.7 },
  boton: {
    minHeight: 52,
    borderRadius: bordes.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espaciado.lg,
    flexDirection: 'row',
    gap: espaciado.sm,
  },
  botonAnchoCompleto: { width: '100%' },
  botonPrimario: { backgroundColor: colores.forest },
  botonSecundario: {
    backgroundColor: colores.limeSoft,
    borderWidth: 1,
    borderColor: colores.line,
  },
  botonFantasma: { backgroundColor: 'transparent' },
  botonPeligro: {
    backgroundColor: colores.dangerSoft,
    borderWidth: 1,
    borderColor: colores.danger,
  },
  botonDeshabilitado: { opacity: 0.5 },
  textoBoton: { fontSize: 16, fontWeight: '700' },
  textoBotonPrimario: { color: colores.white },
  textoBotonSecundario: { color: colores.forest },
  textoBotonFantasma: { color: colores.forest },
  textoBotonPeligro: { color: colores.danger },
  campo: { marginBottom: espaciado.lg },
  etiquetaCampo: { marginBottom: espaciado.sm },
  input: {
    minHeight: 52,
    borderRadius: bordes.md,
    borderWidth: 1,
    borderColor: colores.line,
    backgroundColor: colores.paper,
    color: colores.ink,
    fontSize: 16,
    paddingHorizontal: espaciado.md,
    paddingVertical: espaciado.sm,
  },
  inputMultiline: { minHeight: 110, textAlignVertical: 'top' },
  badge: {
    paddingHorizontal: espaciado.sm,
    paddingVertical: espaciado.xs,
    borderRadius: bordes.pill,
    alignSelf: 'flex-start',
  },
  textoBadge: { fontSize: 12, fontWeight: '700' },
  badgeOk: { backgroundColor: colores.successSoft },
  badgePendiente: { backgroundColor: colores.warningSoft },
  badgeEnCurso: { backgroundColor: colores.infoSoft },
  badgeError: { backgroundColor: colores.dangerSoft },
  badgeConflicto: { backgroundColor: colores.dangerSoft },
  textoBadgeOk: { color: colores.success },
  textoBadgePendiente: { color: colores.warning },
  textoBadgeEnCurso: { color: colores.info },
  textoBadgeError: { color: colores.danger },
  textoBadgeConflicto: { color: colores.danger },
  aviso: {
    borderRadius: bordes.md,
    padding: espaciado.md,
    marginBottom: espaciado.md,
  },
  vacio: {
    paddingVertical: espaciado.xxl,
    alignItems: 'center',
  },
  vacioDetalle: { marginTop: espaciado.sm, textAlign: 'center' },
  filaDato: { marginBottom: espaciado.md },
  valorDato: { marginTop: espaciado.xs },
  separador: {
    height: 1,
    backgroundColor: colores.line,
    marginVertical: espaciado.lg,
  },
});

