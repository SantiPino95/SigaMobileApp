import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Boton, CampoTexto } from '@/src/componentes/interfaz';
import { reactivarColaTrasSesion } from '@/src/baseDatos/sincronizacionRepositorio';
import { descargarCatalogos } from '@/src/servicios/inicio';
import { useTiendaSesion } from '@/src/tiendas/sesionTienda';
import { useTiendaRed } from '@/src/tiendas/redTienda';
import { colores, bordes, espaciado, tipografia } from '@/src/tema';
import { obtenerMensajeDeError } from '@/src/utilidades/errores';

const USUARIOS_PRUEBA = [
  { email: 'ingeniero@siga.demo', etiqueta: 'Ingeniero' },
  { email: 'operario@siga.demo', etiqueta: 'Operario' },
  { email: 'contratista@siga.demo', etiqueta: 'Contratista' },
];

export default function PantallaLogin() {
  const router = useRouter();
  const iniciarSesion = useTiendaSesion((s) => s.iniciarSesion);
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Intenta iniciar sesión del usuario. Valida campos, llama a la API,
   * reactiva la cola de sincronización si existe, descarga catálogos si hay
   * red y redirige al inicio.
   */
  async function iniciarSesionUsuario() {
    if (!email.trim() || !contrasena) {
      setError('Ingresá tu email y tu contraseña.');
      return;
    }

    setCargando(true);
    setError(null);

    try {
      await iniciarSesion(email, contrasena);

      try {
        await reactivarColaTrasSesion();
      } catch {
        // Si falla, la cola se reactivará en el próximo ingreso.
      }

      const estado = useTiendaSesion.getState();
      const red = useTiendaRed.getState();
      if (
        estado.token &&
        estado.usuario &&
        red.conectado &&
        red.internetAlcanzable !== false
      ) {
        try {
          await descargarCatalogos(estado.token, estado.usuario);
        } catch {
          // La app funciona con los catálogos ya guardados localmente.
        }
      }

      router.replace('/');
    } catch (errorInicio) {
      const mensaje = obtenerMensajeDeError(errorInicio);
      setError(
        mensaje.includes('credencial') || mensaje.includes('contraseña')
          ? 'Email o contraseña incorrectos.'
          : mensaje,
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={estilos.raiz}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={estilos.hero}>
        <View style={estilos.marca}>
          <View style={estilos.logo}>
            <Text style={estilos.logoTexto}>S</Text>
          </View>
          <Text style={estilos.marcaTexto}>SIGA</Text>
        </View>
        <Text style={estilos.heroTitulo}>Tu campo,{'\n'}siempre a mano.</Text>
        <Text style={estilos.heroTexto}>
          Registrá eventos con fotos y ubicación, incluso sin conexión.
        </Text>
        <View style={estilos.heroPuntos}>
          <Text style={estilos.heroPunto}>•simple</Text>
          <Text style={estilos.heroPunto}>•offline</Text>
          <Text style={estilos.heroPunto}>•seguro</Text>
        </View>
      </View>

      <View style={estilos.panel}>
        <Text style={tipografia.label}>ACCESO AL SISTEMA</Text>
        <Text style={[tipografia.title, estilos.titulo]}>Iniciar sesión</Text>
        <Text style={[tipografia.bodyMuted, estilos.descripcion]}>
          Ingresá con tu email y contraseña.
        </Text>

        {error ? <Text style={estilos.error}>{error}</Text> : null}

        <CampoTexto
          etiqueta="Email"
          valor={email}
          onChange={(valor) => {
            setEmail(valor);
            setError(null);
          }}
          placeholder="nombre@ejemplo.com"
          teclado="email-address"
        />
        <CampoTexto
          etiqueta="Contraseña"
          valor={contrasena}
          onChange={(valor) => {
            setContrasena(valor);
            setError(null);
          }}
          placeholder="Tu contraseña"
          secure
        />

        <Boton onPress={iniciarSesionUsuario} cargando={cargando} estilo={estilos.boton}>
          {cargando ? 'Ingresando…' : 'Ingresar a SIGA'}
        </Boton>

        {__DEV__ ? (
          <View style={estilos.demo}>
            <Text style={tipografia.label}>USUARIOS DE PRUEBA · siga2026</Text>
            {USUARIOS_PRUEBA.map((usuario) => (
              <Pressable
                key={usuario.email}
                onPress={() => {
                  setEmail(usuario.email);
                  setContrasena('siga2026');
                  setError(null);
                }}
                style={({ pressed }) => [
                  estilos.demoFila,
                  pressed && estilos.demoPresionado,
                ]}
              >
                <Text style={estilos.demoEtiqueta}>{usuario.etiqueta}</Text>
                <Text style={estilos.demoEmail}>{usuario.email}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.cream },
  hero: {
    backgroundColor: colores.forest,
    paddingTop: espaciado.xxl,
    paddingHorizontal: espaciado.xl,
    paddingBottom: espaciado.xxxl,
  },
  marca: { flexDirection: 'row', alignItems: 'center', gap: espaciado.sm },
  logo: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.lime,
  },
  logoTexto: {
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
    color: colores.forestDeep,
    fontSize: 22,
    fontWeight: '700',
  },
  marcaTexto: {
    color: colores.lime,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 2,
  },
  heroTitulo: {
    color: colores.cream,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    marginTop: espaciado.xl,
  },
  heroTexto: {
    color: '#d9e6dc',
    fontSize: 15,
    lineHeight: 22,
    marginTop: espaciado.md,
  },
  heroPuntos: { flexDirection: 'row', gap: espaciado.md, marginTop: espaciado.lg },
  heroPunto: { color: colores.lime, fontSize: 13, fontWeight: '600' },
  panel: {
    flex: 1,
    backgroundColor: colores.cream,
    borderTopLeftRadius: bordes.xl,
    borderTopRightRadius: bordes.xl,
    marginTop: -espaciado.xl,
    paddingHorizontal: espaciado.xl,
    paddingTop: espaciado.xl,
    paddingBottom: espaciado.xxl,
  },
  titulo: { marginTop: espaciado.sm },
  descripcion: { marginBottom: espaciado.xl },
  error: {
    color: colores.danger,
    backgroundColor: colores.dangerSoft,
    borderRadius: bordes.sm,
    padding: espaciado.md,
    marginBottom: espaciado.lg,
    fontSize: 14,
  },
  boton: { marginTop: espaciado.sm },
  demo: { marginTop: espaciado.xl },
  demoFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: espaciado.sm,
    borderBottomWidth: 1,
    borderBottomColor: colores.line,
  },
  demoPresionado: { opacity: 0.6 },
  demoEtiqueta: { color: colores.forest, fontSize: 14, fontWeight: '700' },
  demoEmail: { color: colores.muted, fontSize: 13 },
});
