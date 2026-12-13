import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Aviso,
  Boton,
  CampoTexto,
  Encabezado,
  Pantalla,
  Tarjeta,
  TituloSeccion,
} from '@/src/componentes/interfaz';
import {
  obtenerCampanas,
  obtenerTiposEvento,
} from '@/src/baseDatos/catalogosRepositorio';
import { crearInforme } from '@/src/baseDatos/informesRepositorio';
import { useTiendaSesion } from '@/src/tiendas/sesionTienda';
import { useEstaConectado } from '@/src/tiendas/redTienda';
import { useTiendaSincronizacion } from '@/src/tiendas/sincronizacionTienda';
import { colores, bordes, espaciado, tipografia } from '@/src/tema';
import type { NuevaFotoInput, NuevoInformeInput } from '@/src/tipos/dominio';
import { obtenerMensajeDeError } from '@/src/utilidades/errores';
import {
  archivoExiste,
  borrarArchivo,
  guardarFotoLocal,
} from '@/src/utilidades/archivos';
import {
  formatoCoordenadas,
  formatoFechaHora,
  ahoraUtcIso,
} from '@/src/utilidades/formato';
import { nuevoIdentificador } from '@/src/utilidades/identificadores';
import { normalizarFoto } from '@/src/utilidades/fotos';

interface OpcionCampo {
  clave: string;
  campanaId: string;
  campanaNombre: string;
  campanaPotreroId: string;
  potreroNombre: string;
}

const ETAPAS = ['Dónde', 'Qué pasó', 'Evidencia'];

export default function PantallaNuevoInforme() {
  const router = useRouter();
  const usuario = useTiendaSesion((s) => s.usuario);
  const online = useEstaConectado();
  const informeId = useMemo(() => nuevoIdentificador(), []);
  const camaraRef = useRef<CameraView>(null);
  const [permisoCamara, pedirPermisoCamara] = useCameraPermissions();

  const [paso, setPaso] = useState(1);
  const [opciones, setOpciones] = useState<OpcionCampo[]>([]);
  const [opcion, setOpcion] = useState<OpcionCampo | null>(null);
  const [tipos, setTipos] = useState<{ id: string; nombre: string }[]>([]);
  const [tipo, setTipo] = useState<{ id: string; nombre: string } | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [fecha, setFecha] = useState(() => ahoraUtcIso());
  const [fotos, setFotos] = useState<NuevaFotoInput[]>([]);
  const [latitud, setLatitud] = useState<number | null>(null);
  const [longitud, setLongitud] = useState<number | null>(null);
  const [ubicando, setUbicando] = useState(false);
  const [capturando, setCapturando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [campanas, tiposEvento] = await Promise.all([
          obtenerCampanas(),
          obtenerTiposEvento(),
        ]);

        const lista: OpcionCampo[] = [];
        for (const campana of campanas) {
          if (campana.estado !== 'Activa' && campana.estado !== 'Planificada') {
            continue;
          }

          for (const potrero of campana.potreros) {
            if (potrero.estado === 'Anulada') {
              continue;
            }

            lista.push({
              clave: `${campana.id}:${potrero.id}`,
              campanaId: campana.id,
              campanaNombre: campana.nombre,
              campanaPotreroId: potrero.id,
              potreroNombre: potrero.potreroNombre,
            });
          }
        }

        setOpciones(lista);
        setTipos(
          tiposEvento.map((item) => ({ id: item.id, nombre: item.nombre })),
        );
      } catch {
        setError('No se pudieron cargar las campañas guardadas.');
      }
    })();
  }, []);

  /**
   * Solicita permisos de ubicación y obtiene la posición GPS actual.
   * Si no se conceden permisos, el informe se guarda igual sin coordenadas.
   */
  const capturarUbicacion = useCallback(async () => {
    setUbicando(true);
    setError(null);

    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (permiso.granted !== true) {
        setError(
          'No se pudo acceder a la ubicación. El informe se guarda igual, sin coordenadas.',
        );
        return;
      }

      const posicion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setLatitud(posicion.coords.latitude);
      setLongitud(posicion.coords.longitude);
    } catch {
      setError('No se pudo obtener la ubicación. Podés seguir sin ella.');
    } finally {
      setUbicando(false);
    }
  }, []);

  useEffect(() => {
    void capturarUbicacion();
  }, [capturarUbicacion]);

  /**
   * Toma una foto con la cámara, la normaliza a JPEG comprimido, la guarda
   * localmente y la agrega al estado de fotos del informe.
   */
  async function tomarFoto() {
    setCapturando(true);
    setError(null);

    try {
      const respuesta = await camaraRef.current?.takePictureAsync({
        quality: 0.7,
      });

      if (!respuesta?.uri) {
        throw new Error('No se pudo tomar la foto.');
      }

      const preparada = await normalizarFoto(respuesta.uri);
      const fotoId = nuevoIdentificador();
      const guardada = await guardarFotoLocal({
        informeId,
        fotoId,
        uriOrigen: preparada,
      });

      setFotos((actuales) => [
        ...actuales,
        {
          id: fotoId,
          uriLocal: guardada.uri,
          mime: 'image/jpeg',
          tamano: guardada.tamano,
          hash: null,
          fechaCaptura: ahoraUtcIso(),
          latitud,
          longitud,
        },
      ]);
    } catch (errorFoto) {
      setError(obtenerMensajeDeError(errorFoto));
    } finally {
      setCapturando(false);
    }
  }

  /**
   * Elimina una foto del estado y borra su archivo local si existe.
   * @param foto - Foto a eliminar.
   */
  function quitarFoto(foto: NuevaFotoInput) {
    if (archivoExiste(foto.uriLocal)) {
      borrarArchivo(foto.uriLocal);
    }
    setFotos((actuales) => actuales.filter((item) => item.id !== foto.id));
  }

  /**
   * Guarda el informe completo en SQLite (incluyendo fotos y cola de sincronización).
   * Si hay conexión, inicia la sincronización automática. Luego redirige al detalle.
   */
  async function guardarInforme() {
    if (!opcion || !tipo) {
      setError('Completá el potrero y el tipo de evento.');
      return;
    }

    if (!usuario) {
      setError('No hay una sesión activa.');
      return;
    }

    setGuardando(true);
    setError(null);

    try {
      const entrada: NuevoInformeInput = {
        id: informeId,
        usuarioId: usuario.id,
        empresaId: usuario.empresaId,
        campanaPotreroId: opcion.campanaPotreroId,
        potreroNombre: opcion.potreroNombre,
        tipoEventoId: tipo.id,
        tipoEventoNombre: tipo.nombre,
        fecha,
        descripcion: descripcion.trim() || null,
        ubicacion:
          latitud != null && longitud != null
            ? formatoCoordenadas(latitud, longitud)
            : null,
        latitud,
        longitud,
        fotos,
      };

      await crearInforme(entrada);
      await useTiendaSincronizacion.getState().actualizarPendientes();

      if (online) {
        await useTiendaSincronizacion.getState().sincronizar('informe');
      }

      router.replace(`/informes/${informeId}`);
    } catch (errorGuardar) {
      setError(obtenerMensajeDeError(errorGuardar));
      setGuardando(false);
    }
  }

  const puedeAvanzar = paso === 1 ? Boolean(opcion) : true;

  return (
    <Pantalla>
      <Encabezado
        titulo="Nuevo informe"
        subtitulo="Guardamos en el teléfono, después enviamos"
      />

      <View style={styles.etapas}>
        {ETAPAS.map((etiqueta, indice) => {
          const numero = indice + 1;
          return (
            <View key={etiqueta} style={styles.etapa}>
              <View
                style={[
                  styles.etapaCirculo,
                  numero === paso && styles.etapaActual,
                  numero < paso && styles.etapaLista,
                ]}
              >
                <Text
                  style={[
                    styles.etapaNumero,
                    (numero === paso || numero < paso) && styles.etapaNumeroActivo,
                  ]}
                >
                  {numero < paso ? '✓' : String(numero)}
                </Text>
              </View>
              <Text style={styles.etapaEtiqueta}>{etiqueta}</Text>
            </View>
          );
        })}
      </View>

      {error ? <Aviso tipo="error">{error}</Aviso> : null}

      {paso === 1 ? (
        <>
          <TituloSeccion>1 · ¿Dónde viste el evento?</TituloSeccion>
          {opciones.length === 0 ? (
            <Tarjeta>
              <Text style={tipografia.bodyMuted}>
                No hay campañas activas descargadas. Conectate a la red para
                actualizar los datos.
              </Text>
            </Tarjeta>
          ) : (
            <ScrollView style={styles.lista} nestedScrollEnabled>
              {opciones.map((item) => {
                const seleccionado = opcion?.clave === item.clave;
                return (
                  <Pressable
                    key={item.clave}
                    onPress={() => setOpcion(item)}
                    style={({ pressed }) => [
                      styles.opcion,
                      seleccionado && styles.opcionSeleccionada,
                      pressed && styles.presionado,
                    ]}
                  >
                    <Text style={styles.opcionTitulo}>{item.potreroNombre}</Text>
                    <Text style={styles.opcionSubtitulo}>
                      {item.campanaNombre}
                    </Text>
                    <Text style={styles.opcionCheck}>
                      {seleccionado ? '✓' : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </>
      ) : null}

      {paso === 2 ? (
        <>
          <TituloSeccion>2 · ¿Qué pasó?</TituloSeccion>
          <Text style={[tipografia.label, styles.etiqueta]}>TIPO DE EVENTO</Text>
          <View style={styles.chips}>
            {tipos.map((item) => {
              const seleccionado = tipo?.id === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTipo(item)}
                  style={({ pressed }) => [
                    styles.chip,
                    seleccionado && styles.chipSeleccionado,
                    pressed && styles.presionado,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipTexto,
                      seleccionado && styles.chipTextoSeleccionado,
                    ]}
                  >
                    {item.nombre}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <CampoTexto
            etiqueta="Descripción (opcional)"
            valor={descripcion}
            onChange={setDescripcion}
            placeholder="Contá brevemente qué viste…"
            multiline
            maxLength={2000}
            autoCapitalize="sentences"
          />

          <Tarjeta estilo={styles.fechaTarjeta}>
            <Text style={tipografia.label}>FECHA Y HORA</Text>
            <TextInput
              style={styles.inputFecha}
              value={fecha}
              onChangeText={setFecha}
              placeholder={ahoraUtcIso()}
              editable
            />
            <Text style={styles.fechaValor}>{formatoFechaHora(fecha)}</Text>
            <Boton
              variante="fantasma"
              onPress={() => setFecha(ahoraUtcIso())}
            >
              Usar la hora actual
            </Boton>
          </Tarjeta>
        </>
      ) : null}

      {paso === 3 ? (
        <>
          <TituloSeccion>3 · Evidencia y ubicación</TituloSeccion>

          {permisoCamara?.granted ? (
            <View style={styles.camaraContenedor}>
              <CameraView
                ref={camaraRef}
                style={styles.camara}
                facing="back"
              />
            </View>
          ) : (
            <Tarjeta>
              <Text style={tipografia.bodyMuted}>
                Permití el uso de la cámara para adjuntar fotos al informe.
              </Text>
              <Boton
                variante="secundario"
                onPress={() => void pedirPermisoCamara()}
                estilo={styles.botonSeccion}
              >
                Permitir cámara
              </Boton>
            </Tarjeta>
          )}

          <Boton
            onPress={tomarFoto}
            deshabilitado={!permisoCamara?.granted || capturando}
            estilo={styles.botonSeccion}
          >
            {capturando ? 'Guardando foto…' : 'Sacar foto'}
          </Boton>

          {fotos.length > 0 ? (
            <View style={styles.galeria}>
              {fotos.map((foto) => (
                <View key={foto.id} style={styles.miniaturaContenedor}>
                  <Image source={{ uri: foto.uriLocal }} style={styles.miniatura} />
                  <Pressable
                    onPress={() => quitarFoto(foto)}
                    style={styles.botonBorrar}
                  >
                    <Text style={styles.botonBorrarTexto}>×</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          <Tarjeta estilo={styles.ubicacionTarjeta}>
            <Text style={tipografia.label}>UBICACIÓN</Text>
            <Text style={styles.ubicacionValor}>
              {formatoCoordenadas(latitud, longitud)}
            </Text>
            <Boton
              variante="secundario"
              onPress={() => void capturarUbicacion()}
              deshabilitado={ubicando}
              estilo={styles.botonSeccion}
            >
              {ubicando ? 'Buscando ubicación…' : 'Actualizar ubicación'}
            </Boton>
          </Tarjeta>

          <Tarjeta estilo={styles.resumen}>
            <Text style={tipografia.label}>RESUMEN</Text>
            <Text style={styles.resumenTexto}>
              {opcion?.potreroNombre} · {tipo?.nombre}
            </Text>
            <Text style={tipografia.bodyMuted}>
              {fotos.length} foto(s) · {formatoFechaHora(fecha)}
            </Text>
          </Tarjeta>
        </>
      ) : null}

      <View style={styles.navegacion}>
        {paso > 1 ? (
          <Boton
            variante="secundario"
            onPress={() => setPaso(paso - 1)}
            anchoCompleto={false}
            estilo={styles.botonAtras}
          >
            Atrás
          </Boton>
        ) : null}

        {paso < 3 ? (
          <Boton
            onPress={() => setPaso(paso + 1)}
            deshabilitado={!puedeAvanzar}
            anchoCompleto={paso === 1}
            estilo={paso === 2 ? styles.botonSiguiente : undefined}
          >
            Siguiente
          </Boton>
        ) : (
          <Boton
            onPress={guardarInforme}
            cargando={guardando}
            deshabilitado={guardando}
            estilo={styles.botonGuardar}
          >
            {guardando ? 'Guardando…' : 'Guardar informe'}
          </Boton>
        )}
      </View>

      {!online ? (
        <Aviso tipo="advertencia">
          Estás sin conexión. El informe se guarda en el teléfono y se envía
          automáticamente cuando vuelva la red.
        </Aviso>
      ) : null}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  etapas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: espaciado.lg,
  },
  etapa: { alignItems: 'center', flex: 1 },
  etapaCirculo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colores.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.paper,
  },
  etapaActual: { backgroundColor: colores.forest, borderColor: colores.forest },
  etapaLista: { backgroundColor: colores.leafSoft, borderColor: colores.leaf },
  etapaNumero: { color: colores.muted, fontWeight: '700' },
  etapaNumeroActivo: { color: colores.white },
  etapaEtiqueta: {
    color: colores.muted,
    fontSize: 11,
    marginTop: espaciado.xs,
  },
  lista: { maxHeight: 360 },
  opcion: {
    backgroundColor: colores.paper,
    borderWidth: 1,
    borderColor: colores.line,
    borderRadius: bordes.md,
    padding: espaciado.lg,
    marginBottom: espaciado.sm,
    minHeight: 66,
    justifyContent: 'center',
  },
  opcionSeleccionada: {
    borderColor: colores.forest,
    borderWidth: 2,
    backgroundColor: colores.limeSoft,
  },
  opcionTitulo: { fontSize: 16, fontWeight: '700', color: colores.ink },
  opcionSubtitulo: { color: colores.muted, fontSize: 13, marginTop: 2 },
  opcionCheck: {
    position: 'absolute',
    right: espaciado.lg,
    color: colores.forest,
    fontWeight: '700',
  },
  presionado: { opacity: 0.7 },
  etiqueta: { marginBottom: espaciado.sm },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciado.sm,
    marginBottom: espaciado.xl,
  },
  chip: {
    paddingHorizontal: espaciado.md,
    paddingVertical: espaciado.sm,
    borderRadius: bordes.pill,
    borderWidth: 1,
    borderColor: colores.line,
    backgroundColor: colores.paper,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipSeleccionado: {
    backgroundColor: colores.forest,
    borderColor: colores.forest,
  },
  chipTexto: { color: colores.ink, fontSize: 14, fontWeight: '600' },
  chipTextoSeleccionado: { color: colores.white },
  fechaTarjeta: { marginTop: espaciado.md },
  inputFecha: {
    minHeight: 52,
    borderRadius: bordes.md,
    borderWidth: 1,
    borderColor: colores.line,
    backgroundColor: colores.paper,
    color: colores.ink,
    fontSize: 16,
    paddingHorizontal: espaciado.md,
    paddingVertical: espaciado.sm,
    marginBottom: espaciado.sm,
  },
  fechaValor: {
    color: colores.ink,
    fontSize: 17,
    fontWeight: '700',
    marginVertical: espaciado.sm,
  },
  camaraContenedor: {
    height: 230,
    borderRadius: bordes.lg,
    overflow: 'hidden',
    marginBottom: espaciado.md,
    backgroundColor: colores.forestDeep,
  },
  camara: { flex: 1 },
  botonSeccion: { marginBottom: espaciado.md },
  galeria: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciado.sm,
    marginBottom: espaciado.md,
  },
  miniaturaContenedor: {
    width: 78,
    height: 78,
    borderRadius: bordes.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  miniatura: { width: '100%', height: '100%' },
  botonBorrar: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colores.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonBorrarTexto: { color: colores.white, fontSize: 17, lineHeight: 20 },
  ubicacionTarjeta: { marginTop: espaciado.md },
  ubicacionValor: {
    color: colores.ink,
    fontSize: 16,
    marginVertical: espaciado.sm,
  },
  resumen: { marginTop: espaciado.md, backgroundColor: colores.limeSoft },
  resumenTexto: {
    color: colores.forest,
    fontSize: 16,
    fontWeight: '700',
    marginVertical: espaciado.xs,
  },
  navegacion: {
    flexDirection: 'row',
    gap: espaciado.sm,
    marginTop: espaciado.xl,
  },
  botonAtras: { flex: 1 },
  botonSiguiente: { flex: 1 },
  botonGuardar: { flex: 1 },
});

