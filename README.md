# SIGA Campo

App móvil desarrollada con **React Native + Expo + TypeScript** para operarios, ingenieros y contratistas de campo de SIGA. Permite registrar informes de campo (eventos) con fotografías y ubicación GPS, guardarlos en el teléfono y sincronizarlos con **ApiSiga** al recuperar la conexión, incluso trabajando sin internet.

---

## 📱 ¿Qué hace la app?

SIGA Campo es una herramienta de captura de datos en campo con enfoque **offline-first**:

1. **Inicio de sesión**: autenticación contra ApiSiga con credenciales de usuario. El token se guarda de forma segura en el dispositivo.
2. **Descarga de catálogos**: al iniciar sesión se descargan campañas, potreros, establecimientos, tipos de evento y tipos de tarea desde la API y se almacenan localmente en SQLite.
3. **Registro de informes**: en tres pasos (dónde, qué pasó, evidencia) el operario crea un informe con fotos (cámara, comprimidas a JPEG), ubicación GPS opcional y descripción. Todo se guarda localmente aunque no haya red.
4. **Sincronización**: los informes pendientes se envían a ApiSiga automáticamente al abrir la app, al volver al primer plano o de forma manual, con reintentos, backoff progresivo y control de idempotencia para no duplicar datos.
5. **Consulta y detalle**: listado de informes con estado de sincronización (`Pendiente`, `Enviando`, `Sincronizado`, `Con error`, `Conflicto`) y detalle de cada uno con sus fotos y estados individuales.
6. **Ajustes**: información de la cuenta, botón de sincronización manual, liberación de espacio (borrar fotos ya sincronizadas) y cierre de sesión.

---

## 🔌 Conexión con ApiSiga

La app se comunica con **ApiSiga** (la API web de SIGA) a través de una capa de conexión ubicada en `src/conexion/`.

### URL base

La URL base se define en `src/configuracion/conexion.ts`:

- Variable de entorno: `EXPO_PUBLIC_API_URL` (opcional).
- Por defecto: `http://10.0.2.2:5100/` en emulador Android (apunta a la máquina host) y `http://localhost:5100/` en el resto.

### Autenticación

Todos los endpoints (excepto el login) requieren un **token Bearer** en el encabezado `Authorization`.

| Paso | Endpoint | Método | Descripción |
|------|----------|--------|-------------|
| 1 | `/api/v1/auth/login` | POST | Inicia sesión con email y contraseña. Devuelve token, expiración y datos del usuario. |
| 2 | `/api/v1/auth/yo` | GET | Obtiene los datos de la sesión actual (requiere token). |
| 3 | `/api/v1/auth/logout` | POST | Cierra la sesión en el servidor (opcional, se ignora si no existe). |

### Catálogos

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/v1/campanas` | GET | Lista de campañas (filtro por empresa, excluir anuladas). |
| `/api/v1/potreros` | GET | Lista de potreros (filtro por empresa, excluir inactivos). |
| `/api/v1/establecimientos` | GET | Lista de establecimientos (filtro por empresa, excluir inactivos). |
| `/api/v1/tipos-evento` | GET | Tipos de evento disponibles. |
| `/api/v1/tipos-tarea` | GET | Tipos de tarea disponibles. |

### Informes y fotografías

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/v1/eventos` | POST | Crea un nuevo evento/informe (modo `direct`). |
| `/api/v1/eventos/{id}/fotografias` | POST | Sube una fotografía asociada a un evento (multipart). |
| `/api/v1/sincronizacion` | POST | Envía operaciones en lote (modo `batch`). |

### Modos de sincronización

Se configura con la variable `EXPO_PUBLIC_SYNC_MODE`:

- **`direct`** (por defecto en desarrollo): cada informe se envía individualmente al crearse vía `POST /api/v1/eventos`.
- **`batch`**: las operaciones se acumulan en una cola local y se envían en lote vía `POST /api/v1/sincronizacion` con claves de idempotencia para evitar duplicados.

### Flujo offline-first

Cuando no hay conexión:

1. El informe se guarda en **SQLite** con estado `PENDIENTE`.
2. Las fotos se guardan localmente en el sistema de archivos del dispositivo.
3. La operación se registra en la **cola de sincronización** (`sync_cola`).
4. Al recuperar la conexión, el motor de sincronización (`src/sincronizacion/`) procesa la cola:
   - Envía el informe a ApiSiga.
   - Sube las fotografías pendientes.
   - Actualiza los estados a `SINCRONIZADO`, `ERROR` o `CONFLICTO`.
   - Reintenta automáticamente con backoff progresivo (30s, 2m, 5m, 15m, 30m) en caso de fallo de red o error del servidor.

---

## 📂 Estructura del proyecto

El código fuente está organizado en carpetas con nombres en español:

```
src/
├── conexion/          # Capa de red: cliente HTTP, autenticación, eventos, catálogos
├── configuracion/     # URL de la API, timeouts y modo de sincronización
├── baseDatos/         # SQLite: esquema, repositorios, sincronización, catálogos, metadatos
├── tiendas/           # Stores de Zustand: sesión, sincronización y red
├── sincronizacion/    # Motor de sincronización con ApiSiga
├── tipos/             # Tipos de dominio y de API (TypeScript)
├── utilidades/        # Errores, archivos, fotos, formato, roles e identificadores
├── almacenamiento/    # Almacenamiento seguro del token de sesión (expo-secure-store)
├── servicios/         # Bootstrap y descarga inicial de catálogos
├── tema/              # Colores, espaciado, bordes, tipografía y sombras
└── componentes/       # Componentes de UI reutilizables
```

Las rutas de navegación viven en `app/` (expo-router):

```
app/
├── _layout.tsx                 # Layout raíz: inicialización, sesión, red
├── (auth)/
│   ├── _layout.tsx             # Layout de autenticación
│   └── login.tsx               # Pantalla de inicio de sesión
└── (app)/
    ├── _layout.tsx             # Layout de la app (post-login)
    ├── index.tsx               # Pantalla de inicio
    ├── ajustes.tsx             # Ajustes y cuenta
    └── informes/
        ├── index.tsx           # Listado de informes
        ├── nuevo.tsx           # Crear informe (3 pasos)
        └── [id].tsx            # Detalle de un informe
```

---

## 📋 Manual de usuario rápido

Sigue estos pasos para comenzar a usar SIGA Campo en el día a día:

| Paso | Acción | Qué hacer |
|------|--------|-----------|
| 1 | **Iniciar sesión** | Ingresá tu correo y contraseña. La app descarga tu sesión y los catálogos de tu empresa. |
| 2 | **Crear un informe** | En 3 pasos: **Dónde** (campaña, potrero, establecimiento) → **Qué pasó** (tipo de evento, tarea, fecha, descripción) → **Evidencia** (fotos y GPS opcional). |
| 3 | **Guardar** | El informe queda en el teléfono con estado `Pendiente`, aunque no tengas internet. |
| 4 | **Sincronizar** | La app envía los informes pendientes automáticamente al abrirse o al pulsar "Sincronizar" en Ajustes. |
| 5 | **Consultar estado** | En el listado ves si cada informe está `Pendiente`, `Enviando`, `Sincronizado`, `Con error` o `Conflicto`. |
| 6 | **Ajustes y cuenta** | Revisá tus datos, forzó una sincronización, liberá espacio borrando fotos ya enviadas o cerrá sesión. |

**Credenciales de prueba** (solo en modo desarrollo):

| Usuario | Rol |
|---------|-----|
| `ingeniero@siga.demo` | Ingeniero agrónomo |
| `operario@siga.demo` | Operario de campo |
| `contratista@siga.demo` | Contratista |

Contraseña común para todos: `siga2026`

---

## ⚙️ Requisitos e instalación

- Node.js 22+ y npm.
- ApiSiga corriendo y accesible desde el dispositivo/emulador.
- Expo Go (móvil) o emulador Android / simulador iOS.
- Para Android con API local, usar `10.0.2.2` como host. Para dispositivo físico, usar la IP de la PC en la misma red.

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno (opcional)
# Copia y edita .env si necesitas cambiar la URL de la API
# EXPO_PUBLIC_API_URL=http://tu-ip:5100/
# EXPO_PUBLIC_API_TIMEOUT_MS=20000
# EXPO_PUBLIC_SYNC_MODE=batch

# 3. Iniciar la app
npm start         # Metro / Expo Dev Server
npm run android   # Abrir en Android
npm run ios       # Abrir en iOS (requiere macOS)
npm run web       # Versión web para pruebas rápidas

# 4. Verificar tipos de TypeScript
npm run typecheck
```

---

## 🛠️ Tecnologías utilizadas

- **React Native** + **Expo** (~58) — framework móvil.
- **TypeScript** — tipado estático.
- **expo-router** — navegación basada en archivos.
- **Zustand** — manejo de estado global (sesión, sincronización, red).
- **expo-sqlite** — base de datos local SQLite.
- **expo-secure-store** — almacenamiento seguro del token.
- **expo-camera** — captura de fotografías.
- **expo-location** — ubicación GPS.
- **expo-image-manipulator** — compresión de fotos a JPEG.
- **@react-native-community/netinfo** — detección de conectividad.
- **react-hook-form** + **zod** — formularios y validación.

---

## 📄 Documentación adicional

En la carpeta `docs/` encontrarás dos PDFs de apoyo (no se suben al repositorio):

- `SIGA_Campo_Presentacion_Cliente.pdf` — presentación visual y manual de usuario para el cliente.
- `SIGA_Campo_Documentacion_Tecnica_Defensa.pdf` — documentación técnica para defensa académica (arquitectura, almacenamiento de claves, comunicación con la API y preguntas probables del tribunal).

---

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Consulta el archivo `LICENSE` para más detalles.
