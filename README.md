# HabitFlow

Aplicación local y privada para construir hábitos que duran. Todo el progreso vive en el
dispositivo del usuario: sin cuentas, sin servidores y sin dependencias de red.

> **Estado:** Fase 7 (PWA y funcionalidades finales) completada. Proyecto completo; consulta el plan y el avance en [`TASKS.md`](./TASKS.md).

## Stack

- **React 19** + **TypeScript** + **Vite 8**
- **Tailwind CSS v4** (plugin oficial de Vite) y **Lucide React** para iconografía
- **IndexedDB** (capa propia con migraciones versionadas) para los datos de dominio
- **localStorage** para preferencias de la app
- **PWA propia**: manifest, iconos e instalación nativa; service worker generado en el build sin librerías externas
- **Notificaciones del sistema** mediante Notification API / `ServiceWorkerRegistration.showNotification`
- **Vitest + Testing Library + fake-indexeddb** para pruebas
- **ESLint 10** (flat config) con `typescript-eslint` y reglas de React Hooks

## Puesta en marcha

Requiere Node.js 20.19+ (desarrollado con Node 26).

```bash
npm install
npm run dev        # servidor de desarrollo
npm run build      # typecheck + build de producción
npm run preview    # sirve la build de producción en /HabitFlow/
npm run test       # ejecuta la batería de pruebas
npm run test:watch # pruebas en modo vigilancia
npm run lint       # análisis estático
npm run typecheck  # comprobación de tipos
```

## Despliegue en GitHub Pages

El sitio publicado está en `https://josedav97.github.io/HabitFlow/`. Cada push a `main`
ejecuta el workflow `.github/workflows/deploy.yml`, que instala dependencias, compila con
`npm run build` (con `base: '/HabitFlow/'`) y publica `dist` en GitHub Pages.

Para que funcione, en **Settings → Pages → Build and deployment** la fuente (*Source*) debe estar
en **GitHub Actions**. No es necesario subir la carpeta `dist` al repositorio.

`npm run preview` sirve la build con la misma base `/HabitFlow/` para probar en local el service
worker, el modo sin conexión y la instalación. El service worker solo se registra en producción
(`npm run build` + `npm run preview`), no en `npm run dev`.

## Arquitectura

```
src/
├─ app/                    # Composición de la aplicación
│  ├─ App.tsx              # Providers + estados globales (carga, error, onboarding, shell)
│  ├─ navigation.ts        # Vistas, etiquetas e hashes
│  └─ useHashRoute.ts      # Enrutado ligero por hash (#/inicio, #/habitos, #/calendario, #/estadisticas, #/logros, #/perfiles)
├─ core/                   # Infraestructura sin dependencias de React
│  ├─ db/
│  │  ├─ database.ts       # Conexión, transacciones y helpers tipados de IndexedDB
│  │  └─ migrations.ts     # Esquema versionado (v1 + v2 con `reminders`)
│  ├─ storage/preferences.ts # Preferencias tipadas y saneadas en localStorage
│  └─ utils/               # cn, ids, fechas locales (claves YYYY-MM-DD, semanas ISO, meses y años)
├─ components/
│  ├─ ui/                  # Primitivas reutilizables: Button, Input, Textarea, Modal,
│  │                       # ConfirmDialog, Avatar, Logo, ToastProvider
│  └─ layout/              # AppShell, Sidebar, Topbar, MobileNav
├─ features/
│  ├─ preferences/         # Tema de la interfaz (claro / oscuro / sistema)
│  │  ├─ theme.ts          # Resolución del tema, aplicación al DOM y transición circular
│  │  ├─ themeContext.ts / ThemeProvider.tsx / useTheme.ts
│  │  └─ components/       # ThemeToggle, ThemeSelector, AppearanceCard
│  ├─ profiles/            # Dominio + estado + UI de perfiles
│  │  ├─ types.ts          # Profile, paleta de colores, avatares
│  │  ├─ profileValidation.ts
│  │  ├─ profileRepository.ts  # Acceso a IndexedDB (store `profiles` + borrado en cascada)
│  │  ├─ profileService.ts     # Reglas de negocio y errores tipados
│  │  ├─ profilesContext.ts / ProfilesProvider.tsx / useProfiles.ts
│  │  ├─ components/       # Onboarding, ProfileFormFields, ProfileFormModal,
│  │  │                    # ProfileCard, ProfileSwitcher, DeleteProfileDialog
│  │  └─ pages/ProfilesPage.tsx
│  ├─ habits/              # Dominio + estado + UI de hábitos y registros diarios
│  │  ├─ types.ts          # Habit, HabitEntry, tipos, iconos, colores y días
│  │  ├─ habitValidation.ts    # Normalización, validación y lectura segura de registros
│  │  ├─ habitRepository.ts    # Acceso a IndexedDB (`habits`, `entries`) y borrado en cascada
│  │  ├─ habitService.ts       # Reglas de negocio y errores tipados
│  │  ├─ habitFormat.ts        # Programación, etiquetas y progreso semanal
│  │  ├─ habitStreak.ts        # Racha actual, récord personal y resumen por perfil
│  │  ├─ habitsContext.ts / HabitsProvider.tsx / useHabits.ts / useToday.ts
│  │  ├─ components/       # HabitFormModal, HabitIcon, TodayHabitCard, HabitManageCard,
│  │  │                    # ArchivedHabitCard, RelapseDialog, DeleteHabitDialog
│  │  └─ pages/HabitsPage.tsx
│  ├─ achievements/        # Gamificación: rachas, insignias y mensajes
│  │  ├─ types.ts              # Achievement, umbrales de racha (3 a 365 días)
│  │  ├─ achievementCatalog.ts # Catálogo de insignias con título, descripción e icono
│  │  ├─ achievementLogic.ts   # Identificadores, validación y cálculo de logros nuevos
│  │  ├─ achievementRepository.ts # Acceso a IndexedDB (store `achievements`)
│  │  ├─ motivation.ts         # Mensajes motivacionales y comprensivos ante recaídas
│  │  ├─ achievementsContext.ts / AchievementsProvider.tsx / useAchievements.ts
│  │  ├─ components/       # BadgeGrid, HabitStreaksSection, AchievementsSummaryCard
│  │  └─ pages/AchievementsPage.tsx
│  ├─ calendar/            # Calendario mensual/anual e historial (solo lectura)
│  │  ├─ calendarFormat.ts     # Ventana de actividad, resumen diario, intensidad, semanas y historial
│  │  ├─ components/       # MonthCalendar, DayDetailPanel, YearHeatmap, HabitHistorySection
│  │  └─ pages/CalendarPage.tsx
│  ├─ statistics/          # Estadísticas semanales y mensuales (derivadas, solo lectura)
│  │  ├─ statisticsLogic.ts    # Periodos, cumplimiento, comparaciones, rankings y evolución
│  │  ├─ components/       # EvolutionChart, HabitRanking, HabitStatsList, StatisticsSummaryCard
│  │  └─ pages/StatisticsPage.tsx
│  ├─ pwa/                 # PWA: instalación y service worker
│  │  ├─ pwaInstall.ts         # Captura de `beforeinstallprompt`, instalación y modo standalone
│  │  ├─ registerServiceWorker.ts # Registro en producción, estado sin conexión y `navigator.onLine`
│  │  └─ components/PwaCard.tsx # Estado real de instalación y modo sin conexión
│  ├─ reminders/           # Recordatorios diarios y notificaciones del sistema
│  │  ├─ types.ts / reminderLogic.ts / reminderService.ts / reminderRepository.ts
│  │  ├─ notificationService.ts # Permiso y envío con Notification API o service worker
│  │  ├─ remindersContext.ts / RemindersProvider.tsx / useReminders.ts
│  │  └─ components/ReminderCard.tsx
│  ├─ backup/              # Exportación e importación completa de datos
│  │  ├─ types.ts / backupValidation.ts / backupService.ts
│  │  └─ components/BackupCard.tsx
│  └─ dashboard/
│     ├─ components/TodaySummaryCard.tsx
│     └─ pages/DashboardPage.tsx
└─ test/                   # setup.ts y mock controlable de matchMedia
```

En la raíz del proyecto viven `public/` (manifest, iconos PWA y favicon), `pwa/service-worker.js`
(plantilla del service worker a la que el build inyecta los recursos y la versión) y
`vite.config.ts` (base `/HabitFlow/` y plugin que genera `dist/sw.js`).

### Capas y reglas

- **`core`** no conoce React ni features: solo IndexedDB, localStorage y utilidades.
- **`features/*`** contiene tipos, repositorios (acceso a datos), servicios (reglas de negocio),
  estado (contexto) y UI de la feature.
- **`components/ui`** y **`components/layout`** son presentacionales y reutilizables.
- **`app`** compone todo y decide qué pantalla mostrar.
- Las rutas `@/…` apuntan a `src/…`.

## Persistencia

### IndexedDB — base `habiflow` (versión 2)

| Store          | keyPath | Índices                                                                 |
| -------------- | ------- | ----------------------------------------------------------------------- |
| `profiles`     | `id`    | `by-name-key` (único, `nameKey`)                                        |
| `habits`       | `id`    | `by-profile` (`profileId`)                                              |
| `entries`      | `id`    | `by-profile`, `by-habit`, `by-habit-date` (`habitId,date`), `by-profile-date` |
| `achievements` | `id`    | `by-profile`, `by-profile-key` (`profileId,key`)                        |
| `reminders`    | `profileId` | `by-profile` (`profileId`)                                          |

- La versión 2 añade el store `reminders` mediante una migración nueva; la versión 1 permanece
  intacta y los datos existentes se conservan al actualizar.

- Los cambios de esquema se hacen añadiendo una nueva entrada a `migrations` (nunca modificando
  una ya publicada). `LATEST_DB_VERSION` se deriva de la lista.
- `withTransaction` encapsula el trabajo en una transacción y garantiza `abort` + propagación de
  errores.

### Aislamiento entre perfiles

- Todos los stores de dominio guardan `profileId` y tienen un índice `by-profile`.
- Los repositorios de cada feature deberán consultar **siempre** filtrando por el perfil activo.
- `deleteProfileWithData` borra en una única transacción el perfil y sus registros en `habits`,
  `entries`, `achievements` y `reminders`. Está cubierto por pruebas que verifican que los datos
  de otros perfiles permanecen intactos.
- Los hábitos y sus registros se leen siempre filtrando por el perfil activo; los registros
  heredados o incompletos se ignoran al leer para no romper la interfaz.

### Hábitos y registros

- **`habits`**: `{ id, profileId, name, nameKey, kind: 'build' | 'quit', icon, tone, frequency,
  target: { quantity, unit } | null, status: 'active' | 'archived', archivedAt, createdAt, updatedAt }`.
  - `frequency` es `{ type: 'daily' }`, `{ type: 'weekdays', days: [1..7] }` (lunes = 1) o
    `{ type: 'weekly', timesPerWeek: 1..7 }`. Los hábitos a abandonar son siempre diarios y sin
    objetivo de cantidad.
  - El nombre se normaliza y es único por perfil (sin distinguir mayúsculas ni espacios extra),
    incluso frente a hábitos archivados.
- **`entries`**: `{ id: `${habitId}:${date}`, profileId, habitId, date: 'YYYY-MM-DD', status:
  'completed' | 'relapse', count, note, createdAt, updatedAt }`. El id determinista garantiza un
  único registro por hábito y día local; `completed` cuenta como hecho (o día limpio) y `relapse`
  guarda una nota opcional en hábitos a abandonar.
- **Borrado en cascada**: al eliminar un hábito se borran todos sus registros en la misma
  transacción (`by-habit`). Al eliminar un perfil se borran sus hábitos y registros.
- **Cálculos**: la programación de hoy depende de la frecuencia (los hábitos «veces por semana»
  cuentan cualquier día) y el progreso semanal se calcula de lunes a domingo.

### Calendario e historial

- **Sin cambios de esquema**: el calendario reutiliza `habits` y `entries` (versión 1) y es de
  solo lectura; registrar o deshacer sigue haciéndose desde la página de Hábitos.
- **Día del calendario**: incluye los hábitos activos ese día según su frecuencia y fecha de
  creación, y cualquier hábito con un registro esa fecha (aunque esté archivado o fuera de su
  programación). Un hábito archivado conserva su ventana histórica hasta `archivedAt` y deja de
  aparecer como programado después.
- **Resumen diario**: total, completados, recaídas, pendientes y proporción. Los días futuros solo
  muestran hábitos programados (sin pendientes).
- **Intensidad anual (0–4)**: 0 sin completados; 1, 2, 3 y 4 según la proporción completada
  (< 1/3, ≥ 1/3, ≥ 2/3 y 100 %). Las recaídas se marcan con un anillo y las notas se muestran en
  el detalle del día y en el historial.
- **Historial por hábito**: registros agrupados por mes de más reciente a más antiguo, con
  estadísticas de completados / días limpios y recaídas; incluye hábitos archivados.
- **Mapa anual**: semanas completas de lunes a domingo (como GitHub Contributions), con etiquetas
  de mes, leyenda de intensidad y desplazamiento horizontal en pantallas pequeñas.

### Logros y rachas

- **Sin cambios de esquema**: los logros usan el store `achievements` ya existente en la versión 1.
- **Registro `Achievement`**: `{ id: `${profileId}:${habitId}:streak:${días}`, profileId, habitId,
  key: 'streak:<días>', thresholdDays, unlockedAt }`. El identificador determinista evita
  duplicados y `by-profile` / `by-profile-key` mantienen los logros aislados por perfil.
- **Rachas**: solo cuentan los días programados según la frecuencia; en «días concretos» los días
  libres no rompen ni suman. Un día sin registro o con recaída corta la racha; si hoy sigue
  pendiente no se rompe (aún queda día). Un hábito archivado congela su racha en `archivedAt`.
  El récord personal es la mejor racha histórica del hábito.
- **Insignias**: umbrales de 3, 7, 14, 30, 60, 90, 180 y 365 días. Se evalúan desde el récord de
  cada hábito al cargar y tras cada cambio; una insignia ya conseguida se conserva aunque después
  se ajuste un registro. La sincronización inicial es silenciosa y los desbloqueos nuevos se
  notifican una sola vez con un toast.
- **Borrado en cascada**: al eliminar un hábito se borran también sus logros en la misma
  transacción; al eliminar un perfil se borran todos sus datos.

### Estadísticas

- **Sin cambios de esquema**: las estadísticas son derivadas y de solo lectura sobre `habits` y
  `entries` (versión 1) del perfil activo; no se guarda ningún dato nuevo.
- **Periodos**: las semanas van de lunes a domingo y los meses son naturales; la vista arranca en el
  periodo actual y permite navegar a periodos anteriores (nunca a fechas futuras).
- **Cumplimiento**: solo cuentan los días programados dentro de la ventana activa del hábito (desde
  su creación hasta hoy, o hasta la fecha de archivo inclusive). El día de hoy pendiente no resta;
  los hábitos «veces por semana» prorratean sus repeticiones entre los días activos; las recaídas
  cuentan como oportunidades no completadas y el porcentaje se limita al 100 %.
- **Comparaciones**: diferencia en puntos porcentuales y en completados frente a la semana o mes
  anterior; sin datos comparables se muestra un guion.
- **Rankings**: 3 hábitos más constantes (mayor cumplimiento) y 3 más difíciles (menor
  cumplimiento), con desempate estable.
- **Evolución**: 8 semanas o 6 meses terminando en el periodo seleccionado, dibujados con gráfico de
  barras propio (SVG/HTML y tokens semánticos, sin librerías de gráficos). Cada barra es un botón
  accesible con detalle al pasar el cursor o enfocar, y al pulsarla o usar «Ver este periodo» se
  cambia el periodo mostrado.

### PWA y modo sin conexión

- **Manifest** (`public/manifest.webmanifest`): `display: standalone`, `lang: es`, `start_url` y
  `scope` relativos (`./`) para respetar `/HabitFlow/`, iconos 192×192, 512×512 y maskable
  512×512, más `apple-touch-icon` de 180×180 y metadatos móviles/Apple en `index.html`.
- **Instalación**: `src/features/pwa/pwaInstall.ts` captura `beforeinstallprompt` al arrancar
  (`initPwaInstallCapture` en `main.tsx`), guarda el evento en memoria y expone `canInstall`,
  `isStandalone` y `promptInstall()`. El botón «Instalar app» lanza el diálogo nativo y muestra
  el resultado; si el navegador no ofrece el diálogo, la tarjeta muestra instrucciones manuales.
  `appinstalled` y `(display-mode: standalone)` / `navigator.standalone` marcan la app como
  instalada.
- **Service worker**: `pwa/service-worker.js` es una plantilla; el plugin
  `pwaServiceWorkerPlugin` de `vite.config.ts` inyecta en `dist/sw.js` la lista exacta de
  recursos de `dist` (shell, assets, fuentes, iconos y manifest), la versión hash de la caché y la
  ruta del shell. En `install` precarga todo y hace `skipWaiting`; en `activate` borra cachés
  antiguas de `habiflow-shell-*` y hace `clients.claim`; las navegaciones usan red primero con
  respaldo en caché (`index.html`) y el resto de recursos propios usa caché primero con
  actualización en red. `notificationclick` enfoca una ventana existente o abre la app.
- **Registro**: `registerServiceWorker()` se llama en `main.tsx` y solo registra si
  `import.meta.env.PROD`; el ámbito y el script respetan `import.meta.env.BASE_URL`. El estado
  (`idle`, `registering`, `ready`, `unsupported`, `error`) alimenta la tarjeta «App instalable».
  En desarrollo no se registra nada para evitar cachés obsoletas.

### Recordatorios diarios

- **Store `reminders`**: `{ profileId, enabled, time: 'HH:MM', lastNotifiedDate: 'YYYY-MM-DD' | null,
  updatedAt }`, con clave `profileId` e índice `by-profile`. Por defecto cada perfil empieza
  desactivado a las `20:00`; los registros heredados o corruptos se sanean al leer.
- **Permiso**: se consulta el estado real (`default`, `granted`, `denied` o `unsupported`) y solo
  se pide permiso al activar el recordatorio. Sin permiso concedido no se guarda como activo y se
  explica el bloqueo o la falta de soporte.
- **Cuándo se envía**: la hora local actual debe ser igual o posterior a `time`, `enabled` debe
  estar activo, `lastNotifiedDate` no puede ser hoy y deben existir hábitos activos programados
  para hoy sin registro `completed` (los hábitos a abandonar cuentan como pendientes si no tienen
  día limpio). El aviso usa `serviceWorkerRegistration.showNotification` si hay service worker o
  `new Notification` como alternativa, con título «HabitFlow · Recordatorio diario» y hasta tres
  nombres de hábitos pendientes.
- **Una vez al día**: tras enviar (o si no hay pendientes) se guarda la fecha local en
  `lastNotifiedDate`, de modo que no se repite al recargar ni en las comprobaciones siguientes.
  Se comprueba cada 15 s y al volver a la pestaña, solo mientras HabitFlow está abierta.

### Copias de seguridad

- **Formato**: `{ format: 'habiflow-backup', version: 1, exportedAt, profiles, habits, entries,
  achievements, reminders }`. La exportación incluye todos los perfiles y datos válidos de todos
  los stores, ordenados de forma estable, y se descarga como
  `habiflow-copia-YYYY-MM-DD.json`.
- **Validación estricta antes de escribir**: comprueba tamaño máximo del archivo (10 MB), límites
  de entidades (50 perfiles, 1000 hábitos, 100 000 registros, 10 000 logros, 50 recordatorios),
  formato y versión, tipos y opciones, normalización de nombres de perfil/hábito, fechas ISO y
  `YYYY-MM-DD`, frecuencias, objetivos, estados, referencias entre entidades, identificadores
  deterministas, duplicados y notas. Los problemas se agrupan en `BackupValidationError`.
- **Importación atómica**: si la validación pasa, una única transacción `readwrite` limpia y
  vuelve a escribir los cinco stores; cualquier fallo cancela la transacción y deja los datos
  actuales intactos. La interfaz muestra un resumen y pide confirmación antes de reemplazar; tras
  importar, `ProfilesProvider` incrementa `revision` y se recargan perfiles, hábitos, logros y
  recordatorios del perfil activo.

### localStorage — clave `habiflow.preferences.v1`

```json
{ "activeProfileId": "uuid-del-perfil-activo", "theme": "system" }
```

- `theme` acepta `"light"`, `"dark"` o `"system"` (por defecto `"system"`).
- Se sanea cualquier valor leído (JSON corrupto, tipos incorrectos, campos desconocidos). Las
  preferencias antiguas sin `theme` se migran solas a `"system"`.
- Si el perfil guardado ya no existe, se activa el primero disponible; si no hay perfiles, `null`.
- Si localStorage no está disponible, la app sigue funcionando en memoria.

## Tema y sistema de diseño

- **Tokens semánticos** definidos en `src/index.css` (`--hf-canvas`, `--hf-surface`, `--hf-line`,
  `--hf-ink-*`, `--hf-accent-*`, `--hf-success-*`, `--hf-danger-*`, sombras…). Los componentes
  usan utilidades como `bg-surface`, `text-ink-muted` o `border-line`, nunca colores fijos por
  tema; así todo el diseño se adapta con un solo cambio de tokens.
- **Tema claro / oscuro / sistema**: `ThemeProvider` resuelve la preferencia, la aplica a
  `<html data-theme="…">` (junto a `color-scheme` y `meta[name="theme-color"]`), escucha cambios
  del sistema operativo y sincroniza el tema entre pestañas mediante el evento `storage`.
- **Sin destellos (FOUC)**: un script en línea en `index.html` lee la preferencia y fija
  `data-theme` antes de que se pinte la aplicación.
- **Transición circular**: al cambiar de tema se usa la View Transitions API con una expansión
  `clip-path` desde el botón pulsado; si el navegador no la soporta o hay movimiento reducido, el
  cambio es inmediato.
- **Selector accesible**: la tarjeta «Apariencia» del dashboard usa radios nativos con vistas
  previas de cada tema; el botón sol/luna de la barra superior (y del onboarding) alterna rápido
  entre claro y oscuro.

## Funcionalidad actual (Fase 7)

- **Onboarding** cuando no hay perfiles: nombre, avatar y color con validación y botón de tema.
- **Crear, editar, cambiar y eliminar perfiles** desde la interfaz.
- **Selector de perfil** en la barra superior con navegación por teclado (flechas, Escape).
- **Eliminación segura**: diálogo de confirmación, borrado en cascada y activación automática de
  otro perfil (o vuelta al onboarding si era el último).
- **Restauración de sesión**: al reabrir la app se recupera el último perfil activo y el tema.
- **Apariencia**: tema claro, oscuro o del sistema persistente, con botón rápido siempre accesible.
- **Hábitos positivos y a abandonar** (página «Hábitos», `#/habitos`):
  - Crear y editar con nombre, tipo, icono, color, frecuencia (todos los días, días concretos o
    veces por semana) y objetivo diario (cantidad + unidad) en los positivos.
  - Sección «Hoy» con los hábitos programados, progreso del día, check de cumplimiento y progreso
    semanal en los hábitos «veces por semana».
  - Hábitos a abandonar: marcar día limpio, registrar una recaída con nota opcional (diálogo
    comprensivo) y deshacer.
  - Lista «Todos los hábitos» con edición, archivado y eliminación; sección «Archivados» para
    reactivar o eliminar conservando el historial hasta el borrado definitivo.
  - Estados vacío, de carga y de error con reintento; toasts y validación por campo.
- **Calendario e historial** (página «Calendario», `#/calendario`):
  - Vista mensual de lunes a domingo con indicadores por día (barra de progreso, día completo,
    progreso parcial y punto de recaída) y navegación entre meses con «Hoy».
  - Detalle de solo lectura del día seleccionado: hábitos, estado (Hecho, Día limpio, Recaída,
    Pendiente o Programado), progreso y notas de recaída.
  - Vista anual tipo GitHub Contributions con intensidad por día, resumen de días con actividad y
    recaídas, navegación entre años, «Este año» y salto al mes al pulsar un día.
  - Historial por hábito con selector (incluidos los archivados), estadísticas y registros
    agrupados por mes; estado vacío con acceso directo a Hábitos.
- **Logros y rachas** (página «Logros», `#/logros`):
  - Resumen del perfil con mejor racha activa, récord personal e insignias conseguidas, más un
    mensaje motivacional que se adapta al estado real (racha viva, récord previo o recaídas).
  - Catálogo de 8 insignias (3, 7, 14, 30, 60, 90, 180 y 365 días) con estado bloqueada o
    conseguida, fecha, hábitos donde se logró y barra de progreso real hacia la siguiente.
  - Rachas actuales y récords por hábito, incluidos los archivados, con las insignias de cada uno.
  - Aviso con toast al desbloquear una insignia nueva y persistencia en IndexedDB sin repetir el
    aviso al reabrir la app.
  - Rachas y récord visibles también en las tarjetas de «Hoy» de Hábitos.
  - Mensajes comprensivos ante recaídas: en el diálogo antes de confirmar (con la racha viva),
    en la tarjeta del día después de registrar la recaída y en el mensaje motivacional de Logros,
    conservando siempre el récord personal y las insignias ya conseguidas.
- **Estadísticas** (página «Estadísticas», `#/estadisticas`):
  - Pestañas semanal y mensual con navegación entre periodos, botón «Volver al periodo actual» y
    estado «Periodo sin datos».
  - Tarjetas de cumplimiento, comparación con el periodo anterior (puntos y completados) y
    actividad del periodo (hábitos, sin completar y recaídas).
  - Gráfico interactivo de evolución (8 semanas o 6 meses) con detalle por barra, selección de
    periodo y botón «Ver este periodo».
  - Rankings de hábitos más constantes y más difíciles, y lista de cumplimiento por hábito con
    completados, porcentaje, recaídas y variación frente al periodo anterior.
  - Estados vacío (sin hábitos), de carga y de error con reintento; todo aislado por perfil.
- **PWA instalable y sin conexión**:
  - Manifest e iconos propios; botón «Instalar app» con el aviso nativo del navegador cuando está
    disponible e instrucciones manuales si no; estado de app instalada.
  - Service worker real en producción que precarga el shell y permite recargar la aplicación
    completa sin red; tarjeta «App instalable» con el estado real del modo sin conexión.
- **Recordatorio diario**:
  - Ajuste por perfil de activado/desactivado y hora, con permiso real de notificaciones del
    sistema y mensajes claros si está denegado o no hay soporte.
  - Notificación del sistema una vez al día cuando la hora ya se cumplió y quedan hábitos
    pendientes, con marca persistida para no repetir el aviso; solo mientras la app está abierta.
- **Copia de seguridad** (en «Perfiles»):
  - Exportación completa de todos los perfiles y datos a un JSON descargable.
  - Importación validada, con confirmación y resumen, que sustituye todos los datos de forma
    atómica y refresca la interfaz; los archivos inválidos no modifican nada.
- **Panel principal** con resumen de solo lectura de los hábitos de hoy, tarjeta de logros y
  rachas con acceso directo a la página de Logros, tarjeta «Estadísticas de la semana» con acceso
  a Estadísticas, y tarjetas de Recordatorio diario y App instalable.
- **Estados de carga y error** con reintento si IndexedDB no está disponible.
- **Diseño responsive**: sidebar en escritorio (≥1024 px), navegación inferior en móvil, modales
  como hoja inferior en móvil (foco atrapado, Escape, restauración del foco), toasts con barra de
  progreso y respeto por `prefers-reduced-motion`.

## Pruebas

```bash
npm run test
```

- `src/core/db/database.test.ts`: esquema v2, stores e índices (incluido `reminders`), persistencia
  tras reconexión e índice único.
- `src/core/storage/preferences.test.ts`: defaults, fusión, datos corruptos, saneado y `theme`.
- `src/features/preferences/theme.test.ts`: resolución de tema, aplicación al DOM, theme-color,
  transición circular con View Transitions y omisión con movimiento reducido.
- `src/core/utils/date.test.ts`: claves locales `YYYY-MM-DD`, validación, día ISO, suma de días,
  semana de lunes a domingo, formatos largos/cortos/mensuales, cuadrícula mensual, suma de meses y
  días del año (incluido bisiesto).
- `src/features/calendar/calendarFormat.test.ts`: ventana de actividad de hábitos activos y
  archivados, hábitos por día, resumen diario, intensidad 0–4, etiquetas accesibles, historial
  agrupado por mes y semanas/etiquetas del mapa anual.
- `src/features/profiles/profileService.test.ts`: creación, validación, duplicados, edición,
  errores `NOT_FOUND` y borrado en cascada con aislamiento entre perfiles.
- `src/features/habits/habitService.test.ts`: creación y normalización, reglas de hábitos a
  abandonar, validación, duplicados por perfil, edición, archivo/reactivación, cumplimiento diario,
  días limpios, recaídas con nota, borrado en cascada y aislamiento.
- `src/features/habits/habitFormat.test.ts`: programación por frecuencia, etiquetas legibles,
  progreso semanal y estado de hoy.
- `src/app/App.test.tsx`: flujos completos de UI (onboarding, crear, cambiar, selector, editar,
  eliminar, restauración tras reabrir) y tema (Apariencia, botón rápido, seguimiento del sistema,
  persistencia y onboarding).
- `src/features/habits/HabitsPage.test.tsx`: flujos de integración de hábitos (estado vacío,
  creación con frecuencia y objetivo, validaciones, cumplimiento diario, progreso semanal,
  recaídas con nota, edición, archivo/reactivación, eliminación con historial, resumen del panel,
  aislamiento entre perfiles, persistencia y tolerancia a registros heredados).
- `src/features/calendar/CalendarPage.test.tsx`: flujos de integración del calendario (mes con
  indicadores, detalle de días completados/parciales/con recaída, navegación de meses y años, vista
  anual y salto al mes, historial por hábito, estado vacío y hábito archivado).
- `src/features/habits/habitStreak.test.ts`: racha actual con hoy pendiente, días concretos,
  recaídas, hábitos archivados y resumen de mejor racha y récord.
- `src/features/achievements/achievementLogic.test.ts`: umbrales, identificadores deterministas,
  validación de registros, logros nuevos sin duplicados, aislamiento por perfil y mensajes
  motivacionales y de recaída.
- `src/features/achievements/achievementRepository.test.ts`: guardado, orden, filtrado por perfil,
  tolerancia a registros heredados y borrado en cascada al eliminar un hábito.
- `src/features/achievements/AchievementsPage.test.tsx`: flujos de integración de logros (rachas,
  récords e insignias, desbloqueo con aviso, recaída con mensajes comprensivos, aislamiento entre
  perfiles, persistencia sin repetir avisos y estado vacío).
- `src/features/statistics/statisticsLogic.test.ts`: periodos semanales y mensuales, navegación,
  cumplimiento por hábito y periodo (ventana activa, archivo, hoy pendiente, recaídas, días no
  programados, frecuencias y tope del 100 %), comparaciones, rankings, evolución y formateo.
- `src/features/statistics/StatisticsPage.test.tsx`: flujos de integración de estadísticas
  (porcentajes, comparaciones, rankings y evolución semanal/mensual, gráfico interactivo y cambio
  de periodo, periodos sin datos y vuelta al actual, aislamiento entre perfiles y persistencia).
- `src/features/pwa/pwaInstall.test.ts`: captura de `beforeinstallprompt`, lanzamiento del diálogo
  nativo, cancelación y detección de instalación.
- `src/features/pwa/registerServiceWorker.test.ts`: registro solo en producción, ámbito y script,
  estados de soporte, error y reintento.
- `src/features/pwa/PwaCard.test.tsx`: integración de la tarjeta PWA (instalación nativa, aviso e
  instrucciones manuales, estado sin conexión).
- `src/features/reminders/reminderLogic.test.ts`: validación de horas, valores por defecto,
  saneado, vencimiento diario, hábitos pendientes y texto de la notificación.
- `src/features/reminders/reminderService.test.ts`: persistencia por perfil, validaciones, marca
  diaria y borrado en cascada al eliminar el perfil.
- `src/features/reminders/notificationService.test.ts`: permiso y envío con Notification API,
  service worker, denegación y navegador sin soporte.
- `src/features/reminders/remindersUi.test.tsx`: flujos de integración de recordatorios (activar,
  guardar hora, permiso denegado/no compatible, notificación real única, sin aviso si todo está
  completado, aislamiento entre perfiles y persistencia).
- `src/features/backup/backupValidation.test.ts`: validación completa de copias (estructura,
  perfiles, hábitos, registros, logros, recordatorios, límites, duplicados y referencias).
- `src/features/backup/backupService.test.ts`: exportación completa, roundtrip, importación
  atómica, rechazo sin modificar datos y nombre de archivo.
- `src/features/backup/BackupCard.test.tsx`: flujos de exportación descargable, confirmación e
  importación con refresco de UI y rechazo de archivos inválidos.

En total: **149 pruebas en 27 archivos**.

## Estado del proyecto

Las siete fases están completadas y verificadas. El detalle de tareas y criterios de cada fase
está en [`TASKS.md`](./TASKS.md).
