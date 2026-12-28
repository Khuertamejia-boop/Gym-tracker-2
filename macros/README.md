# Mis macros

Web para llevar mis macros y mi plan semanal de comidas, al estilo Fitia. Pensada para el iPhone: se instala en la pantalla de inicio y funciona sin conexión.

Publicada en **https://khuertamejia-boop.github.io/Gym-tracker-2/macros/**. Vive en la carpeta `macros/` del repo de Gym Tracker, pero es una web aparte: tiene sus propios archivos, su propia caché sin conexión (`mis-macros-vN` en `sw.js`) y sus propios datos (`misMacros.v1`). No comparte nada con Gym Tracker.

**Meta diaria:** 2,015 kcal · 178 g de proteína (incluye 1 scoop diario de whey) · 218 g de carbos · 54 g de grasas · 45 g de fibra.

## Qué tiene

- **Hoy:** anillo de calorías restantes, barras de proteína, carbos y grasas, y las comidas del día. Marcas cada comida al comerla, cambias cantidades, intercambias alimentos (misma proteína, mismos carbos o misma grasa) y agregas extras fuera del plan. Incluye agua (3 L + 0.75 L los días de gym) y hábitos (creatina, sol, café hasta las 2 p.m., sueño).
- **Plan:** la semana completa. Cada día tiene un tipo que ordena las comidas alrededor del entreno: gym noche (9:30 p.m.), gym tarde + clase (4 p.m. y clase 7–11 p.m.), gym mañana (8:30 a.m.) o descanso. Se puede editar cada día y copiarlo a otros.
- **Compras:** la lista semanal con casillas.
- **Progreso:** peso en ayunas con promedio de 7 días y gráfica, cintura cada 2 semanas y la regla de ajuste cada 2 semanas.
- **Guía:** intercambios, alimentos que ayudan, hidratación, café, suplementos y lo que le falta al menú.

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

Los días de gym se cambian desde la pestaña Plan.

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
