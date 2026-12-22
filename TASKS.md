# HabitFlow — Plan de desarrollo por fases

> Estado actual: **Fase 6 completada** · Siguiente: **Fase 7 — PWA y funcionalidades finales**
> Última actualización: 2026-12-22

## Reglas del proyecto

- Se trabaja una fase a la vez; no se avanza hasta completar y verificar la actual.
- Sin funcionalidades simuladas ni botones decorativos.
- Todos los datos de dominio viven en IndexedDB; las preferencias en localStorage.
- Cada perfil es dueño aislado de sus datos (`profileId` + índice `by-profile`).
- Código organizado por capas: `core` (infraestructura), `features` (dominio + UI), `components` (UI reutilizable), `app` (composición).

---

## FASE 1 — Fundación del proyecto ✅

### Configuración y herramientas
- [x] Inicializar proyecto con React 19 + TypeScript + Vite 8.
- [x] Configurar Tailwind CSS v4 (`@tailwindcss/vite`) con tokens de marca y animaciones.
- [x] Instalar Lucide React.
- [x] Configurar alias `@/` y scripts de desarrollo, build, lint, typecheck y test.
- [x] Configurar Vitest + Testing Library + fake-indexeddb.

### Arquitectura
- [x] Definir estructura de carpetas escalable (`core`, `features`, `components`, `app`).
- [x] Crear utilidades base (ids, `cn`, fechas).

### Persistencia
- [x] Implementar capa IndexedDB con migraciones versionadas (stores: `profiles`, `habits`, `entries`, `achievements`; índices por `profileId`).
- [x] Implementar repositorio de perfiles sobre IndexedDB.
- [x] Implementar preferencias tipadas en localStorage (`activeProfileId`, con saneado de datos).
- [x] Implementar servicio de perfiles: validación, nombres únicos, edición y borrado en cascada.
- [x] Verificar aislamiento de datos entre perfiles mediante pruebas.

### Perfiles
- [x] Contexto de perfiles (`ProfilesProvider` + `useProfiles`) con restauración de sesión.
- [x] Onboarding para crear el primer perfil.
- [x] Crear perfiles (nombre, avatar y color).
- [x] Cambiar de perfil (selector en la barra superior + página de perfiles).
- [x] Editar perfil (desde el dashboard y desde la página de perfiles).
- [x] Eliminar perfil con confirmación y borrado de todos sus datos.
- [x] Interfaz base: shell con sidebar de escritorio, navegación inferior móvil, dashboard y página de perfiles.
- [x] Notificaciones toast y estados de carga/error.

### Verificación
- [x] Pruebas unitarias de base de datos, preferencias y servicio de perfiles (14 pruebas).
- [x] Pruebas de integración de flujos de UI (9 pruebas): crear, cambiar, editar y eliminar perfiles; validaciones; persistencia tras reabrir.
- [x] `typecheck`, `lint`, `test` y `build` sin errores ni avisos.
- [x] Verificación manual en navegador real: escritorio (1440×900) y móvil (390×844), sin errores de consola.

**Resultado esperado:** aplicación inicial funcionando con almacenamiento persistente y perfiles independientes. ✅

---

## FASE 2 — Diseño e interfaz ✅

### Sistema de diseño
- [x] Tokens semánticos de color, sombras y tipografía en CSS (variables para tema claro y oscuro).
- [x] Tema claro, oscuro y del sistema con preferencia persistida en localStorage (`theme`).
- [x] Aplicación del tema antes del primer pintado (script en `index.html`) para evitar destellos.
- [x] Sincronización con los cambios del sistema operativo y entre pestañas.
- [x] Transición circular del cambio de tema con View Transitions API (respetando movimiento reducido).
- [x] Refactorizar todos los componentes a tokens semánticos (sin colores fijos por tema).

### Interfaz
- [x] Diseño premium y minimalista: fondos ambientales, sombras por token y jerarquía tipográfica.
- [x] Sidebar de escritorio y navegación inferior móvil definitivas, con estados activos e indicador de privacidad.
- [x] Barra superior con botón rápido de tema (claro/oscuro) y selector de perfiles.
- [x] Dashboard principal rediseñado: saludo, perfil activo, tarjeta de Apariencia, perfiles, privacidad y hoja de ruta.
- [x] Tarjeta de Apariencia con selector Claro / Oscuro / Sistema y vistas previas de cada tema.
- [x] Botón de tema disponible también en el onboarding.
- [x] Tarjetas, botones, inputs, modales y formularios pulidos (modal como hoja inferior en móvil).
- [x] Toasts con barra de progreso y colores adaptados al tema.
- [x] Animaciones y microinteracciones: entrada de vistas, hover, iconos animados, check con rebote y scrollbars discretas.
- [x] Diseño responsive completo verificado a 1440×900 y 390×844.

### Verificación
- [x] Pruebas unitarias de tema (resolución, aplicación al DOM, transición circular, movimiento reducido) y preferencias (saneado de `theme`).
- [x] Pruebas de integración: cambiar tema desde Apariencia, botón rápido, onboarding, seguimiento del sistema y persistencia al reabrir.
- [x] `typecheck`, `lint`, `test` (34 pruebas en 5 archivos) y `build` sin errores ni avisos.
- [x] Verificación manual en navegador real (claro y oscuro; escritorio y móvil), sin errores de consola.

**Resultado esperado:** interfaz pulida, responsive y con modo claro/oscuro persistente. ✅

## FASE 3 — Gestión de hábitos ✅

### Hábitos
- [x] Hábitos positivos y hábitos a abandonar, con icono y color propios.
- [x] Frecuencias (todos los días, días concretos o veces por semana) y objetivo diario de cantidad + unidad en los hábitos positivos; los hábitos a abandonar son diarios y sin cantidad.
- [x] Nombres únicos por perfil (sin distinguir mayúsculas) y validación compartida entre formulario y servicio.
- [x] Crear y editar hábitos desde un modal accesible con validación por campo.
- [x] Archivar, reactivar y eliminar hábitos (con confirmación y borrado en cascada de sus registros).
- [x] Registro de cumplimiento diario de los hábitos programados para hoy, progreso del día y progreso semanal (lunes a domingo) en hábitos «veces por semana».
- [x] Días limpios y recaídas con nota opcional en hábitos a abandonar, con opción de deshacer.
- [x] Resumen del día en el panel principal y acceso directo a la página de Hábitos.
- [x] Persistencia en IndexedDB (`habits` y `entries`, un registro por hábito y día) con aislamiento por perfil.
- [x] Estados vacío, de carga y de error con reintento; toasts, modales y diálogos de confirmación.

### Verificación
- [x] Pruebas unitarias del servicio de hábitos (validación, duplicados, edición, archivo/reactivación, cumplimiento, recaídas, borrado en cascada y aislamiento), de formato/frecuencias y de utilidades de fecha.
- [x] Pruebas de integración de UI: crear/editar/archivar/reactivar/eliminar hábitos, frecuencias y objetivos, días limpios y recaídas, resumen del panel, aislamiento entre perfiles y persistencia al reabrir (61 pruebas en 9 archivos).
- [x] `typecheck`, `lint`, `test` y `build` sin errores ni avisos.
- [x] Verificación manual en navegador real (claro y oscuro; escritorio 1440×900 y móvil 390×844), sin errores de consola ni desbordamiento horizontal.
- [x] Corrección detectada durante las pruebas: el foco inicial de `Modal` ya no roba el foco si la persona ya está escribiendo en un campo.

**Resultado esperado:** crear y mantener hábitos positivos o a abandonar, con su programación, objetivo y registro diario persistente y aislado por perfil. ✅

## FASE 4 — Calendario e historial ✅

### Calendario e historial
- [x] Calendario mensual interactivo con indicadores de progreso, días completados, parciales y recaídas.
- [x] Consulta de solo lectura de cada día: hábitos programados, estado, progreso y notas de recaída.
- [x] Historial individual por hábito, agrupado por mes, con estadísticas e inclusión de hábitos archivados.
- [x] Calendario anual tipo GitHub Contributions, con intensidad por día, resumen y desplazamiento horizontal en móvil.
- [x] Navegación entre meses y años, botones «Hoy» / «Este año» y salto al mes al pulsar un día del mapa anual.
- [x] Ventana histórica real: los hábitos archivados conservan sus registros pero dejan de aparecer como programados.
- [x] Estados vacío, de carga y de error con reintento; sin cambios de esquema en IndexedDB.

### Verificación
- [x] Pruebas unitarias de utilidades de fecha (cuadrícula mensual, meses, año bisiesto y formatos) y de la lógica del calendario (ventana de actividad, resumen diario, intensidad, semanas del año, etiquetas y agrupación del historial).
- [x] Pruebas de integración de UI: mes con indicadores, detalle por día, navegación de meses y años, vista anual, historial por hábito, estado vacío y hábito archivado (75 pruebas en 11 archivos).
- [x] `typecheck`, `lint`, `test` y `build` sin errores ni avisos.
- [x] Verificación manual en navegador real (claro y oscuro; escritorio 1440×900 y móvil 390×844), sin errores de consola ni desbordamiento horizontal.
- [x] Correcciones detectadas durante las pruebas: la cuadrícula del calendario y las tarjetas se contraen correctamente en móvil, el historial apila su cabecera en pantallas pequeñas y la vista anual ocupa todo el ancho en escritorio.

**Resultado esperado:** consultar la constancia diaria, mensual y anual, y revisar el historial de cada hábito, todo a partir de los registros reales del perfil activo. ✅

## FASE 5 — Gamificación ✅

### Rachas, logros y mensajes
- [x] Rachas actuales y récords personales por hábito y resumen del perfil, calculados desde los registros reales (frecuencia, hoy pendiente, recaídas y archivo).
- [x] Insignias y logros por racha de 3, 7, 14, 30, 60, 90, 180 y 365 días, con estado bloqueada/conseguida, fecha, hábitos y progreso real.
- [x] Persistencia de logros en IndexedDB (`achievements`) con identificador determinista y aislamiento por perfil; sin cambios de esquema.
- [x] Evaluación automática de logros al cargar y tras cada cambio, con notificación única al desbloquear una insignia nueva y sincronización inicial silenciosa.
- [x] Página «Logros» (`#/logros`) con resumen, mensaje motivacional, catálogo de insignias y rachas por hábito; tarjeta de resumen en el panel principal.
- [x] Mensajes motivacionales y comprensivos ante recaídas en el diálogo, en la tarjeta del día y en la página de Logros.
- [x] Borrado en cascada de los logros de un hábito al eliminarlo y estados vacío, de carga y de error con reintento.

### Verificación
- [x] Pruebas unitarias de rachas y récords (hoy pendiente, días concretos, recaídas, archivo y resumen), de lógica de logros (umbrales, identificadores, duplicados y aislamiento), de mensajes y del repositorio (orden, filtrado y borrado en cascada).
- [x] Pruebas de integración de UI: resumen de rachas e insignias, desbloqueo con aviso, recaída con mensajes comprensivos y conservación del récord, aislamiento entre perfiles, persistencia sin repetir avisos y estado vacío (92 pruebas en 15 archivos).
- [x] `typecheck`, `lint`, `test` y `build` sin errores ni avisos.
- [x] Verificación manual en navegador real (claro y oscuro; escritorio 1440×900 y móvil 390×844), sin errores de consola ni desbordamiento horizontal.
- [x] Ajustes detectados durante las pruebas: la sincronización inicial de logros es silenciosa y no repite avisos al recargar; la navegación inferior con cinco elementos se mantiene legible a 390 px.

**Resultado esperado:** ver rachas y récords personales reales, desbloquear y conservar insignias por constancia con avisos al conseguirlas, y recibir mensajes motivacionales y comprensivos ante recaídas. ✅

## FASE 6 — Estadísticas ✅

### Estadísticas y progreso
- [x] Porcentajes de cumplimiento reales por periodo y por hábito, calculados solo sobre días programados dentro de la ventana activa de cada hábito (creación hasta hoy o archivo inclusive), con hoy pendiente perdonado, hábitos semanales prorrateados y recaídas contadas como oportunidades fallidas.
- [x] Vista semanal (lunes a domingo) y mensual (meses naturales) con navegación entre periodos, botón «Volver al periodo actual» y estado «Periodo sin datos».
- [x] Resumen del periodo con cumplimiento, comparación frente al periodo anterior (puntos porcentuales y completados), actividad, hábitos con datos, pendientes y recaídas.
- [x] Comparaciones de progreso con etiquetas claras («vs. semana anterior», «vs. mes anterior») y estado sin datos comparables.
- [x] Rankings de los 3 hábitos más constantes y los 3 más difíciles, con desempate estable y porcentaje por hábito.
- [x] Evolución histórica interactiva: 8 semanas o 6 meses en gráfico de barras propio (sin librerías externas), con detalle al pasar el cursor, enfocar o pulsar una barra, selección de periodo y botón «Ver este periodo».
- [x] Página «Estadísticas» (`#/estadisticas`) con pestañas Semanal/Mensual, lista de cumplimiento por hábito y estados vacío, de carga y de error con reintento.
- [x] Tarjeta «Estadísticas de la semana» en el panel principal con acceso directo a Estadísticas.
- [x] Navegación de seis secciones (Inicio, Hábitos, Calendario, Estadísticas, Logros y Perfiles) adaptada y legible en móvil a 390 px.
- [x] Estadísticas derivadas y de solo lectura desde `habits` y `entries`; sin cambios de esquema en IndexedDB.

### Verificación
- [x] Pruebas unitarias de la lógica de estadísticas: periodos semanales/mensuales y navegación, cumplimiento por hábito y periodo (frecuencias, ventana de archivo, hoy pendiente, recaídas, días no programados y tope del 100 %), comparaciones, rankings, evolución y formateo.
- [x] Pruebas de integración de UI: porcentajes, comparaciones, rankings y evolución semanal/mensual; gráfico interactivo y cambio de periodo; periodos sin datos y vuelta al actual; aislamiento entre perfiles y persistencia al reabrir (106 pruebas en 17 archivos).
- [x] `typecheck`, `lint`, `test` y `build` sin errores ni avisos.
- [x] Verificación manual en navegador real (claro y oscuro; escritorio 1440×900 y móvil 390×844): gráfico con hover real y botón «Ver este periodo», pestañas, periodos sin datos, tarjeta del panel y navegación inferior de seis elementos sin desbordamiento ni errores de consola.
- [x] Ajuste detectado durante las pruebas: la barra activa del gráfico mantiene su detalle al seleccionar un periodo y el botón «Ver este periodo» actualiza el periodo mostrado.

**Resultado esperado:** consultar el cumplimiento real y su evolución semanal y mensual, comparar periodos y detectar los hábitos más constantes y más difíciles a partir de los registros del perfil activo. ✅

## FASE 7 — PWA y funcionalidades finales
- [ ] Manifest e instalación en PC y móviles.
- [ ] Service worker y funcionamiento sin conexión.
- [ ] Recordatorios y notificaciones.
- [ ] Exportación e importación JSON con validación.
- [ ] Pruebas de funcionamiento completas.
