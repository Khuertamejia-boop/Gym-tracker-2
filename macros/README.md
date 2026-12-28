# Mis macros

Web para llevar mis macros y mi plan semanal de comidas, al estilo Fitia. Pensada para el iPhone: se instala en la pantalla de inicio y funciona sin conexión.

Publicada en **https://khuertamejia-boop.github.io/Gym-tracker-2/macros/**. Vive en la carpeta `macros/` del repo de Gym Tracker, pero es una web aparte: tiene sus propios archivos, su propia caché sin conexión (`mis-macros-vN` en `sw.js`) y sus propios datos (`misMacros.v1`). No comparte nada con Gym Tracker.

**Meta diaria:** 2,015 kcal · 178 g de proteína (incluye 1 scoop diario de whey) · 218 g de carbos · 54 g de grasas · 45 g de fibra.

## Qué tiene

Tres pestañas:

- **Hoy:** calorías y macros del día arriba (se quedan fijos al bajar) y las comidas en tarjetas. Marcas cada alimento con su check, o la comida entera con «Marcar todo». Al tocar un alimento cambias la cantidad o lo cambias por otro equivalente; con «+» agregas. La tira de la semana muestra el menú de cada día. Al final, agua y hábitos.
- **Compras:** la lista semanal en dos columnas, por zonas del supermercado. «Nueva semana» la desmarca.
- **Progreso:** en una pantalla, peso con promedio de 7 días y gráfica, cintura, promedio de lo que comes al día y si toca ajustar el plan. «Anotar» abre la ventana para guardar o borrar registros.

El plan de la semana se edita desde Hoy: el botón de arriba (Gym tarde, Descanso…) cambia cuándo entrenas, y el interruptor «todos los lunes» deja el cambio fijo para ese día de la semana. Sin él, el cambio es solo de ese día.

## Semana por defecto

| Día | Tipo | Almuerzo | Comida de la tarde |
| --- | --- | --- | --- |
| Lunes | Gym tarde + clase | Lentejas | Tilapia |
| Martes | Gym noche | Lentejas | Pescado azul |
| Miércoles | Descanso | Papa | Tilapia |
| Jueves | Gym noche | Lentejas | Tilapia |
| Viernes | Gym tarde + clase | Lentejas | Tilapia |
| Sábado | Descanso | Papa | Pescado azul |
| Domingo | Descanso | Papa | Tilapia |

Los días de gym se cambian con el botón de arriba en Hoy.

## Instalar en el iPhone

1. Abre https://khuertamejia-boop.github.io/Gym-tracker-2/macros/ en Safari.
2. Toca Compartir → **Agregar a inicio**.

Si cambias archivos de la web, sube el número en dos sitios: `VERSION` en `sw.js` y `APP_VERSION` en `app.js` (iguales). La web se actualiza sola al abrirla o volver a ella; también hay un botón en Ajustes → **Buscar actualización**.

## Datos

Todo se guarda solo en el navegador del teléfono (localStorage). Desde Ajustes puedes exportar e importar un respaldo en JSON.

Los valores nutricionales son aproximados (tablas USDA, por 100 g). La base de alimentos y el plan están en `data.js`.

Prueba de navegador: `tests/macros.test.js` (se corre con `tests/run.sh macros`).

## Archivos

- `index.html`, `styles.css`, `app.js`: la web.
- `data.js`: alimentos, tipos de día, plan semanal, lista de compras y reglas de ajuste.
- `sw.js`, `manifest.webmanifest`, `icons/`: instalación y uso sin conexión.
