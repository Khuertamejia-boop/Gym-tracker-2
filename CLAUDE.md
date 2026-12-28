# Mi Gym Tracker — notas para Claude

App web (PWA) para registrar entrenamientos de gimnasio, pensada para usarse en el iPhone.
El dueño habla español, no es técnico y usa la app en el gym: **responde siempre en español,
sin jerga**, y explica los cambios en términos de lo que verá en la pantalla.

Web publicada: https://khuertamejia-boop.github.io/Gym-tracker-2/ (GitHub Pages desde `main`).

## Cómo trabajar en este repo

1. **Publicar directamente en `main`**: el dueño pidió que cada cambio se suba y se publique
   (GitHub Pages lo sirve en ~1 minuto). No abrir PR salvo que lo pida.
2. **Antes de publicar, probar**: `tests/run.sh` (todas) o `tests/run.sh descanso` (una).
   Añade o actualiza una prueba en `tests/` cuando cambies un flujo. Revisa capturas en
   `tests/.out/` (modo claro y oscuro, ancho de iPhone 390 px).
3. **Subir la versión de la caché** en `sw.js` (`const CACHE = 'gymtrack-vN'`) en cada cambio
   de archivos de la app; si no, los iPhone siguen viendo la versión anterior. Si añades un
   archivo nuevo, inclúyelo en `SHELL`.
4. **Registrar cada actualización** (lo pidió el dueño):
   - añade una línea arriba en `CHANGELOG.md` (fecha y qué cambió, en lenguaje simple);
   - actualiza `README.md` si cambia una función;
   - si se toma una decisión de diseño o producto, anótala en "Decisiones" de este archivo.
5. Después de publicar, manda capturas al dueño y dile que, si no ve el cambio, cierre y
   vuelva a abrir la app.

## Arquitectura

Sin compilación: HTML + CSS + JavaScript (módulos ES) servidos tal cual.

- `index.html` — cabecera (título centrado + perfil), `<main id="view">`, barra de 3 pestañas, `<dialog id="sheet">`.
- `js/app.js` — toda la interfaz: pestañas **Mi plan · Entrenar · Progreso**, sesión en modo enfoque,
  resumen final, hoja de compartir, menús y ajustes. Las acciones van por `data-action` → objeto `actions`.
- `js/store.js` — estado en `localStorage` (`gymtrack.v1`), rutinas, sesiones, borrador (`draft`),
  unidades kg/lb (se guarda siempre en kg), récords, progresión, plan semanal (`weekPlan`, cambios de
  "solo esta semana" en `routine.weekOverride`), descanso (`restFor`).
- `js/cloud.js` — Supabase (tabla `gym_data`, un JSON por usuario, fusión con marcas de borrado),
  login con contraseña (el código por correo está oculto, ver Decisiones).
- `js/body.js` + `js/vendor/muscle-map/` — cuerpo realista (hombre/mujer) con músculos en rojo.
- `js/share.js` — imagen para compartir (1080×1920) dibujada en canvas.
- `js/charts.js` — Chart.js (CDN jsdelivr): líneas y mini-gráficos de evolución.
- `js/data/` — catálogo de ejercicios, músculos por ejercicio y plantillas de rutinas.
- `r/` — página del enlace de rutina de entrenador (`r/index.html` + formato `r/codigo.js`); el service worker no la guarda en caché.
- `moderar.html` — página de moderación del administrador (pestañas Fotos · Historias · Otros · Salud) para usar desde el celular; llama a las funciones `admin_*` de Supabase; el service worker no la guarda en caché.
- `worker/historias.js` + `supabase/historias-parte1.sql`/`historias-parte2.sql` — backend de las historias de 24 h de la app de iPhone (Cloudflare R2 + Worker, y Supabase). La web no las usa.
- `sw.js` — funciona sin señal: abre desde la caché y descarga versiones nuevas en segundo plano.
- `macros/` — web aparte **Mis macros** (macros y plan semanal de comidas, 30-11-2026): JS clásico sin módulos, datos en
  `localStorage` (`misMacros.v1`), su propio `macros/sw.js` (si cambias sus archivos, sube `VERSION` ahí y `APP_VERSION` en `macros/app.js`, iguales).
  El `sw.js` de Gym Tracker no la intercepta. Prueba: `tests/macros.test.js`. Detalles en `macros/README.md`.

## Estilo y preferencias del dueño

- **Estilo Apple**: limpio, elegante, mucho aire, tipografía del sistema, números grandes con etiquetas
  pequeñas en mayúsculas espaciadas. "Diseño por encima de todo".
- **Poca información en pantalla**: prefiere plegar/ocultar detalles (se abren al tocar).
  Rechazó por recargados: barra −/+ sobre el teclado y calculadora de discos.
- Colores: **carmesí** principal (`--accent`), **dorado** para logros (`--gold`), **verde** para
  completado (series hechas, check del resumen) y «vas bien / mejoras»; **ámbar** (`--warn`) para «te quedas corto».
- Enseñar maquetas/propuestas antes de cambios grandes de diseño; implementar directo si pide "hazlo".

## Decisiones

- 3 pestañas; la web abre en **Entrenar** (la app de iPhone abre en **Mi plan** desde el 04-10-2026, ver `docs/app-ios/PLAN.md`). Mi plan: anillo semanal, tira L–D, próximo entreno,
  días de entreno en 2×2 y volumen semanal plegado (zona 10–20 series para hipertrofia).
- La cuenta **no** se pide en la configuración inicial: se ofrece tras el 1.er entrenamiento (y el 5.º y 15.º).
  Tarjeta «Guarda tu progreso» (opción A, 26-09-2026): fondo neutro, icono de nube con check (línea carmesí sobre círculo
  suave), una frase y «Ahora no» en gris; nada rosa ni rojo que compita con el banner de Compartir.
- Controles del ejercicio (estilo iPhone): «Aproximación» y «Por lado» son cápsulas pequeñas «+ …» que se tiñen
  de carmesí con «✓» al activarlas (sin interruptor verde); contador de series tipo UIStepper (− | +, sin sombra) con
  el número en la etiqueta «4 series». Elegido entre 3 maquetas (26-09-2026).
  Orden de cápsulas: «Aproximación» siempre la primera (izquierda), «Por lado» y «Nota» (sustituye al 📝;
  «✓ Nota» en carmesí si hay texto; la nota se abre bajo las cápsulas).
- Temporizador de descanso automático al marcar serie; se detiene tras la última serie del entreno.
- Pantalla del entreno (26-09-2026): un solo «⋯» arriba (ejercicio actual: unidad kg/lb, músculos, mover, quitar;
  entrenamiento: añadir, terminar/guardar, descartar). Sin botón «Terminar» arriba ni «⋯» junto al ejercicio ni selector
  kg | lb en la tabla (la cabecera muestra «Peso kg»). Avisos (toast) siempre arriba, estilo notificación.
- Decimales con coma en toda la app (`dec`/`parseDec` en `js/app.js`; campos de peso/RIR son `type=text inputmode=decimal`).
  Ningún campo por debajo de 16 px (Safari hace zoom). Actualizaciones: no recarga con entreno en curso, resumen u hoja abierta.
- Mi plan sin entrenos pendientes: verde solo con la semana completa; si no, «Semana: X de Y» neutro o «Mover … a hoy»
  (un entreno perdido que no se haya hecho ya esta semana) si hoy está libre.
- Ejercicios propios: editar/borrar en su ficha; borrar = `hidden` (sale del buscador, el historial conserva el nombre).
  Tocar un punto de los gráficos de ejercicio abre ese entreno (`session-detail`) para corregir errores.
- Compartir: solo plantilla "Sobre foto" (PNG transparente o sobre foto). El bloque de datos es un
  sticker: se arrastra con un dedo, con dos se pellizca (tamaño, imán al centro) y se gira (imán a recto);
  un toque cambia la alineación izquierda → centro → derecha (sin botón; el icono aparece un momento).
  Nada de botones sobre la imagen. Sin sombra detrás del texto (se probó un halo que seguía al sticker y el dueño lo descartó).
  Botón «Fondo» (26-09-2026) para compartir sin foto: transparente → oscuro → claro (`SHARE_BGS` en `js/app.js`;
  sin carmesí porque tapa el punto rojo de la firma). Firma del sticker: «GYM TRACKER APP» con punto rojo.
  Color del texto: botón «Color» (blanco/negro, `INKS` en `js/share.js`); con foto, automático
  (`autoInk`: brillo de la zona bajo el sticker) hasta que el dueño toque el botón. Se recuerda en `shareLayout.color`. Muestra los músculos trabajados (en texto, máx. 3: los de más series) y una cápsula
  de cristal «¡NUEVO PR!» (sin emoji, texto blanco) si hubo récords. En el resumen (26-09-2026): «Listo» en carmesí y la tarjeta de compartir neutra (el dueño la veía invasiva).
- Login solo con correo y contraseña (26-09-2026): Supabase no deja editar las plantillas de correo sin SMTP
  propio, así que el botón «Entrar con un código» se ocultó. Para recuperarlo: SMTP propio (p. ej. iCloud con
  contraseña de app) + `{{ .Token }}` en "Magic Link or OTP" y "Confirm signup" + volver a poner el botón.
- Elegir rutina (26-09-2026): principiante → pantalla «A» (solo la recomendada, en grande: etiqueta «RECOMENDADA PARA TI»
  sin estrella, 3 cifras DÍAS · EJERCICIOS · MINUTOS, tira «Tu semana», botón «Empezar con esta rutina»); intermedio/avanzado
  (o «Ver otras opciones») → lista «B» estilo Ajustes con selección redonda; la elegida se abre con días, ejerc./día,
  series/semana y minutos (≈ 3 min por serie). Nada de emojis decorativos: rompen la armonía visual
  (26-09-2026 se quitaron todos: récords con `ICON_TROPHY` dorado de línea, iconos de línea en círculo `--accent-soft`, avisos solo texto; ✓ sí se usa).
- Recomendación de rutina (26-09-2026, `recommendTemplate` en `js/store.js`): 1-3 días → Full Body; 4 → Torso/Pierna;
  5 → Torso/Pierna (principiante) o «Torso / Pierna + PPL» (resto); 6-7 → PPL (principiante/intermedio) o Arnold (avanzado).
  La semana es fija (no rota): un ciclo de 3 días (PPL, Arnold) con 5 días deja la pierna 1 vez/semana, por eso no se usa con 5.
  Con 7 días se avisa de dejar uno de descanso.
- Logo (26-09-2026, opción A de 4): pesa blanca redondeada sobre degradado carmesí (#e8354b → #a50d24), estilo iconos de Apple.
  `icons/icon.svg` lleva esquinas redondeadas (favicon, bienvenida); los PNG (`icon-180` para iPhone, 192, 512) van
  cuadrados a sangre porque iOS/Android recortan las esquinas. Reutilizar la misma pesa en la app de Xcode.
- Miniaturas de ejercicios (26-09-2026): zoom automático al músculo principal (`zoomBox` en `js/body.js`, cajas medidas
  en `BOXES`; brazos y hombros se enfocan en un solo lado; piernas, las dos y centradas, lo pidió el dueño). Ilustraciones por ejercicio y cuerpo 3D girable
  quedan para la app de Xcode (en la web solo hay dibujos de frente y espalda).
- Carrusel del entreno (26-09-2026, opción C de 3): tarjetas 52×78 en color, la actual 72×108 con borde carmesí,
  pendientes y hechas al 60 % de opacidad (solo la ilustración; el check verde de las hechas va nítido). Descartadas: círculos (A) y barra de progreso (B).
- Límites al anotar (26-09-2026, `clampEntry`/`maxKg` en `js/store.js`): sin ceros delante; peso > 0 (0 = sin lastre solo en
  peso corporal); reps 1–100 (500 en peso corporal); máximo de peso por ejercicio algo por encima del récord mundial
  (peso muerto 510, sentadilla 510, banca 360, militar 230, prensa 1200) o por equipo (mancuernas 120 c/u, polea 250…).
- Progreso (26-09-2026): 3 fichas con cambio vs. periodo anterior (verde si sube, gris si baja o igual; nada en «Todo»);
  «Series por semana» = media semanal por grupo (media de sus músculos, secundario = ½) con franja 10–20: verde dentro,
  ámbar + «BAJO» si < 10, «ALTO» gris si > 20; minigráficos de ejercicio verdes si el último valor supera al primero,
  gris si no, con cápsula «+7,5 kg» / «↑ 12 %». Verde/ámbar validados para daltonismo (siempre con texto al lado).
- Editor de rutina (26-09-2026, `routineEditorHTML` + `bindRoutineDrag` + `openRoutineExercise`): uno solo para el paso
  «Tu rutina» (tras elegir cualquier plantilla), «Editar» en Entrenar (`edit-day`, vuelve a Entrenar) y en Mi plan.
  Cápsulas de días, filas con miniatura (toque = hoja: series −/+, reps, cambiar por otro del mismo músculo, pasar a otro
  día, quitar) y ≡ para arrastrar. Nombre/semana/días plegados en «Más opciones». Se quitaron las flechas ↑↓.
- Cuentas del dueño: la de **iCloud** es la principal (datos reales); la de **Gmail** es solo para probar la app.
  Al cerrar sesión se sincroniza y se vacía el dispositivo (`S.clearLocal()`), para cambiar de cuenta sin mezclar datos.
- Modo entrenador (03-10-2026): **sin servidor**. La rutina viaja dentro del enlace (`…/r/#GT1-…`, formato en
  `r/codigo.js` y `docs/app-ios/MODO-ENTRENADOR.md`). Interruptor **visible** en Ajustes (no escondido). El entrenador guarda,
  renombra y duplica sus rutinas para reenviarlas o adaptarlas. El mensaje de WhatsApp lleva el enlace y pide «pega este
  mensaje»: la app busca el código dentro (seleccionar a mano un código de ~700 caracteres en WhatsApp es incómodo).
  Se hace en la app de Xcode; la web solo aloja la página del enlace. Cuando la app salga, poner `APP_STORE_URL` en `r/index.html`.
  En «Mis rutinas de entrenador», Compartir es un botón siempre visible en cada fila (al deslizar no era intuitivo).
  Enlaces cortos (03-10-2026): el enlace largo se veía mal; `worker/rutinas.js` (Cloudflare Worker + KV, gratis, cuenta del
  dueño) guarda el código con una clave de 7 letras (`…/r/k7Qx2pA` → redirige a `r/#GT1-…`) y permite actualizar la rutina
  con el mismo enlace. El enlace largo queda de respaldo sin internet. Se sube a mano desde el panel de Cloudflare.
- Moderación (08-10-2026): `moderar.html` se publica junto a la web. Usa solo la clave pública (publishable) y entra con correo y contraseña de una cuenta que esté en la tabla `admins`; la seguridad la dan las funciones `admin_*` y `is_admin()` de Supabase, no esconder la página (lleva `noindex`). Las fotos reportadas salen borrosas hasta tocarlas. Reglas actuales en Supabase: 2 reportes distintos ocultan la foto sola; con 2 strikes el usuario ya no puede subir foto. El archivo se borra del bucket `avatars` desde la página (políticas `avatars_admin_select`/`avatars_admin_delete`).
- Historias de 24 h (08-10-2026, para la app de Xcode): las fotos van a **Cloudflare R2** (bucket privado `historias`, regla `borrar-a-1-dia`), no a Supabase. El Worker `historias` (`https://historias.khuertamejia.workers.dev`, código en `worker/historias.js`, se pega a mano en el panel de Cloudflare; enlace R2 `HISTORIAS` + variables `SUPABASE_URL` y `SUPABASE_ANON_KEY` con la clave pública) nunca decide solo: pregunta a Supabase con el token del usuario (`create_story`, `confirm_story`, `cancel_story`, `story_object_deletable`). Ruta de la foto `…/s/<usuario>/<uuid>.jpg`; el Worker responde 410 pasadas 24 h exactas, máx. 600 KB, solo JPEG, CORS solo para `https://khuertamejia-boop.github.io`. Reglas: la ven yo y mis amigos (sin bloqueos en ningún sentido); **1 historia por cada 24 h** (borrarla no devuelve el cupo); 2 reportes de personas distintas la ocultan sola; «quitar» en `moderar.html` = +1 strike y con 2 no puede publicar (`story_moderation`). Aro verde = historias sin ver, gris = vistas (`story_views`). Limpieza diaria con pg_cron (08:50 UTC). Estados: pending/active/hidden/deleted/removed. Moderación: `admin_pending_stories` y `admin_resolve_story` (devuelve la ruta para que la página pida el borrado al Worker).
- Crews (08-10-2026, app de Xcode; SQL en `supabase/crews.sql`, sin chat): cualquiera crea uno (nombre 3–30, descripción ≤ 140, **sin foto**: iniciales en círculo carmesí, así no hay nada que moderar); se entra con **código de 8** (sin 0/O/1/I; se comparte por mensaje y la app lo detecta al pegar; enlace cuando haya dominio). Límites: 50 por crew, 5 crews por usuario, 3 creados. El creador edita, cambia el código, saca gente (`crew_kicked`: no puede volver) y borra; si se va, pasa al miembro más antiguo; vacío se borra. Dentro: ranking semanal lunes–domingo en la zona horaria del teléfono (entrenos y series; sin privados; no cuentan entrenos de > 80 series o > 6 h; tope 60 series por entreno) y entrenos no privados de los miembros **desde que entraron** (mismo formato que `get_feed`). Bloqueos en cualquier sentido ocultan a la persona. Al unirse se avisa: «Tus entrenos no privados se verán en este crew desde hoy». Acceso a la app en el feed (botón «Crews»), no como pestaña.
- Límites y borrar cuenta (08-10-2026, `supabase/limites-y-cuenta.sql`): `refresh_app_limits()` corre cada hora (pg_cron) y mide base de datos (500 MB), archivos de fotos (1 GB), personas activas en 30 días (50.000) y R2 estimado (10 GB); al 85 % de cualquiera enciende el freno (`app_braked()`: bloquea cuentas nuevas con un trigger en `auth.users` que nunca falla por error propio, y `create_story`); se apaga al bajar del 75 %. El administrador también puede encenderlo a mano (`admin_set_brake`). `admin_usage()` alimenta el termómetro. Borrar cuenta = 2 pasos desde la app: `prepare_account_deletion()` (marca historias y devuelve rutas de archivos para borrarlos en el Worker y en Storage) y luego `delete_my_account()` (los crews con más gente pasan al miembro más antiguo; borra `auth.users` y el resto cae en cascada). Las cuentas de administrador no se borran desde la app. La transferencia (egress) y las peticiones del Worker no se pueden medir desde SQL: se ven en los paneles.
- Bienvenida de la app de Xcode (08-10-2026, opción B de 3): degradado carmesí a pantalla completa, logo de cristal arriba a la izquierda, «Entrena. Anota. Mejora.» entrando palabra por palabra, texto «Tu rutina lista en un minuto. Tus series, tus récords y tu progreso, siempre contigo.», «Empezar» blanco y «Ya tengo cuenta» en texto. Animación ≤ 2 s, sin animación con «Reducir movimiento». Descartadas: logo sobrio (A) y anillo de la semana (C).

- Web de macros (30-11-2026): el dueño la pidió estilo Fitia, limpia y para móvil, y eligió alojarla en `macros/` de este
  repo (desde la sesión no se pudo crear un repo nuevo). Es independiente de Gym Tracker: verde como color principal,
  decimales con punto como su plan de comidas. Solo modo claro (27-12-2026, lo pidió el dueño).
  Rediseño (27-12-2026): se inspira en Fitia (tarjetas, check por alimento, resumen fijo, barra flotante) sin copiar su marca; 3 pestañas
  (Hoy, Compras, Progreso), el dueño vio redundantes Plan y Guía. Aquí sí hay emojis de comida. El plan semanal se edita desde Hoy («todos los lunes»).
  Whey (27-12-2026): 1 scoop diario en la comida E; los datos guardados se migran en `upgrade()` de `macros/app.js` (campo `v`). Los dos service workers solo borran cachés con su propio prefijo
  (`gymtrack-` / `mis-macros-`), porque todas las webs de `khuertamejia-boop.github.io` comparten las cachés del navegador.

## Plan: app nativa para iOS (decidido el 26-09-2026)

- **27-09-2026: la web queda CONGELADA** (solo arreglos). El plan de la app está en `docs/app-ios/PLAN.md`
  (se copia al proyecto de Xcode como `CLAUDE.md`) con el catálogo exportado en `docs/app-ios/datos/*.json`.
  Si cambia el catálogo o las plantillas de la web, volver a exportar esos JSON.

- El dueño hará después una **app nativa en Xcode (SwiftUI)** con Claude integrado en Xcode (26.3+, plan Pro, por tandas).
  La web es la **maqueta viva**: primero se terminan los detalles visuales pendientes y luego se **congela**
  (solo arreglos). Web y app son desarrollos independientes (JS vs Swift); se comparten diseño, decisiones y datos.
- Datos de la app: recomendado **iCloud (CloudKit/SwiftData)**: gratis a cualquier escala, sin cuentas ni correos,
  sincroniza solo los cambios. El dueño **no quiere pagar Supabase Pro (25 $/mes)**.
- Supabase gratis se queda **solo para la web** mientras dura el desarrollo. No se pausa si se usa al menos una vez
  cada 7 días (si se pausa: «Restore» en el panel, sin perder datos). La sincronización actual sube/baja el JSON
  completo, pero con 1–2 usuarios es ~1 % del límite: **no cambiarla**.
- **Para la app de Xcode (la web no puede):** aviso de fin de descanso con el teléfono bloqueado o en otra app
  (notificación local + **Live Activity** en la pantalla bloqueada y la isla dinámica), vibración (Safari en iPhone
  no permite vibrar) y **recordatorios los días de entreno** (notificaciones programadas).
- Importar el historial de la web a la app una vez (exportar JSON desde la web → importar en la app).
  «Respaldo de datos» (exportar) aparece en el menú del perfil siempre, con o sin sesión (27-09-2026).

## Pendientes (al 26-09-2026)

- Confirmar en un iPhone real el giro con dos dedos y el toque para alinear del sticker de Compartir.
- **Siguiente paso del dueño (27-09-2026):** empezar la app en Xcode siguiendo `docs/app-ios/PLAN.md`, fase 1.
- Opcional: hacer más pequeños los enlaces «+ Aproximación / Quitar» bajo las filas de aproximación (lo ofrecí; sin respuesta).
- Pedidas el 26-09-2026, sin hacer aún (necesitan maqueta): **superseries** y **semana de descarga**. Recordatorios → app de Xcode.
- Ahorro: los chats muy largos consumen muchos créditos de la nube; conviene empezar chats nuevos
  (este archivo da el contexto) y agrupar cambios pequeños en un solo mensaje.
