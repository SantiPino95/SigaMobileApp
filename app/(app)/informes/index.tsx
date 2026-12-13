import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  BadgeSincronizacion,
  Encabezado,
  Pantalla,
  Tarjeta,
} from '@/src/componentes/interfaz';
import { listarInformes } from '@/src/baseDatos/informesRepositorio';
import { useTiendaSesion } from '@/src/tiendas/sesionTienda';
import { colores, espaciado, tipografia } from '@/src/tema';
import type { InformeLocal } from '@/src/tipos/dominio';
import { formatoFechaHora } from '@/src/utilidades/formato';

export default function PantallaInformes() {
  const router = useRouter();
  const usuario = useTiendaSesion((s) => s.usuario);
  const [informes, setInformes] = useState<InformeLocal[]>([]);
  const [cargando, setCargando] = useState(true);

  /**
   * Carga los informes del usuario desde SQLite.
   */
  const cargar = useCallback(async () => {
    if (!usuario) {
      return;
    }

    setCargando(true);
    try {
      setInformes(await listarInformes(usuario.id));
    } finally {
      setCargando(false);
    }
  }, [usuario]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  return (
    <Pantalla>
      <Encabezado
        titulo="Mis informes"
        subtitulo="Todos los registros de este dispositivo"
      />

      {cargando ? (
        <Text style={tipografia.bodyMuted}>Cargando…</Text>
      ) : informes.length === 0 ? (
        <Tarjeta>
          <Text style={tipografia.heading}>No hay informes todavía</Text>
          <Text style={[tipografia.bodyMuted, styles.detalle]}>
            Los informes que registres aparecen acá, aún sin conexión.
          </Text>
        </Tarjeta>
      ) : (
        informes.map((informe) => (
          <Tarjeta
            key={informe.id}
            onPress={() => router.push(`/informes/${informe.id}`)}
          >
            <Text style={styles.titulo}>{informe.tipoEventoNombre}</Text>
            <Text style={[tipografia.bodyMuted, styles.subtitulo]}>
              {informe.potreroNombre} · {formatoFechaHora(informe.fecha)}
            </Text>
            {informe.descripcion ? (
              <Text style={[tipografia.body, styles.descripcion]} numberOfLines={2}>
                {informe.descripcion}
              </Text>
            ) : null}
            <View style={styles.estado}>
              <BadgeSincronizacion estado={informe.estadoSync} />
              {informe.fotos.length > 0 ? (
                <Text style={styles.fotos}>
                  {informe.fotos.length} foto(s)
                </Text>
              ) : null}
            </View>
          </Tarjeta>
        ))
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  detalle: { marginTop: espaciado.sm },
  titulo: { fontSize: 17, fontWeight: '700', color: colores.ink },
  subtitulo: { marginTop: espaciado.xs },
  descripcion: { marginTop: espaciado.sm },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: espaciado.md,
  },
  fotos: { color: colores.muted, fontSize: 13 },
});

