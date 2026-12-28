/* Mis macros · datos base
   Valores por 100 g (o 100 ml), aproximados con tablas USDA.
   Pesos de proteínas, papa, lentejas y granos en cocido; avena en seco. */

const GROUPS = {
  prote:   { name: 'Proteínas', emoji: '🍖',     match: 'p' },
  carbo:   { name: 'Carbohidratos', emoji: '🍞', match: 'c' },
  lacteo:  { name: 'Lácteos', emoji: '🥛',       match: 'p' },
  grasa:   { name: 'Grasas', emoji: '🥜',        match: 'f' },
  fruta:   { name: 'Frutas', emoji: '🍎',        match: 'c' },
  verdura: { name: 'Verduras', emoji: '🥗',      match: 'kcal' },
  otros:   { name: 'Otros', emoji: '🍽️',         match: 'kcal' },
};

// id: [nombre, grupo, kcal, proteína, carbos, grasa, fibra, unidad?, g por unidad?]
const FOOD_ROWS = {
  pollo:     ['Pechuga de pollo (cocida)', 'prote', 165, 31.0, 0, 3.6, 0],
  tilapia:   ['Tilapia (cocida)', 'prote', 128, 26.2, 0, 2.7, 0],
  jurel:     ['Jurel o bonito (cocido)', 'prote', 155, 25.0, 0, 6.0, 0],
  atun:      ['Atún en agua, escurrido', 'prote', 116, 25.5, 0, 0.8, 0],
  huevo:     ['Huevo entero', 'prote', 143, 12.6, 0.7, 9.5, 0, 'huevo', 50],
  clara:     ['Clara de huevo', 'prote', 52, 10.9, 0.7, 0.2, 0, 'clara', 33],

  avena:     ['Avena en hojuelas (seca)', 'carbo', 379, 13.2, 67.7, 6.5, 10.1],
  papa:      ['Papa sancochada', 'carbo', 86, 1.7, 20.0, 0.1, 1.8],
  camote:    ['Camote sancochado', 'carbo', 90, 2.0, 20.7, 0.2, 3.3],
  arroz:     ['Arroz blanco (cocido)', 'carbo', 130, 2.7, 28.2, 0.3, 0.4],
  fideos:    ['Fideos (cocidos)', 'carbo', 158, 5.8, 30.9, 0.9, 1.8],
  quinua:    ['Quinua (cocida)', 'carbo', 120, 4.4, 21.3, 1.9, 2.8],
  lentejas:  ['Lentejas (cocidas)', 'carbo', 116, 9.0, 20.1, 0.4, 7.9],
  galleta:   ['Galletas de arroz', 'carbo', 387, 8.2, 81.5, 2.8, 4.2, 'galleta', 9],
  pan:       ['Pan francés', 'carbo', 270, 9.0, 55.0, 1.5, 2.4, 'pan', 30],

  leche:     ['Leche descremada', 'lacteo', 34, 3.4, 5.0, 0.1, 0],
  yogur:     ['Yogur griego natural sin azúcar', 'lacteo', 59, 10.3, 3.6, 0.4, 0],
  whey:      ['Whey Gold Pro (vainilla)', 'lacteo', 400, 80.0, 10.0, 3.33, 0, 'scoop', 30],

  palta:     ['Palta', 'grasa', 160, 2.0, 8.5, 14.7, 6.7],
  aceite:    ['Aceite de oliva', 'grasa', 884, 0, 0, 100, 0, 'cdta', 5],
  almendras: ['Almendras', 'grasa', 579, 21.2, 21.6, 49.9, 12.5],
  chia:      ['Chía', 'grasa', 486, 16.5, 42.1, 30.7, 34.4, 'cda', 10],

  fresas:    ['Fresas', 'fruta', 32, 0.7, 7.7, 0.3, 2.0],
  platano:   ['Plátano de seda', 'fruta', 89, 1.1, 22.8, 0.3, 2.6, 'plátano', 120],
  papaya:    ['Papaya', 'fruta', 43, 0.5, 10.8, 0.3, 1.7],
  manzana:   ['Manzana', 'fruta', 52, 0.3, 13.8, 0.2, 2.4, 'manzana', 180],

  lechuga:   ['Lechuga', 'verdura', 15, 1.4, 2.9, 0.2, 1.3],
  tomate:    ['Tomate', 'verdura', 18, 0.9, 3.9, 0.2, 1.2],
  brocoli:   ['Brócoli (cocido)', 'verdura', 35, 2.4, 7.2, 0.4, 3.3],
  zanahoria: ['Zanahoria (cocida)', 'verdura', 35, 0.8, 8.2, 0.2, 3.0],
  pepino:    ['Pepino', 'verdura', 15, 0.7, 3.6, 0.1, 0.5],
  limon:     ['Jugo de limón', 'verdura', 22, 0.4, 6.9, 0.2, 0.3],

  miel:      ['Miel', 'otros', 304, 0.3, 82.4, 0, 0.2, 'cda', 21],
  canchita:  ['Canchita casera (sin mantequilla)', 'otros', 387, 12.9, 77.8, 4.5, 14.5],
};

const FOOD_EMOJI = {
  pollo: '🍗', tilapia: '🐟', jurel: '🐟', atun: '🥫', huevo: '🥚', clara: '🥚',
  avena: '🥣', papa: '🥔', camote: '🍠', arroz: '🍚', fideos: '🍝', quinua: '🌾', lentejas: '🍲', galleta: '🍘', pan: '🥖',
  leche: '🥛', yogur: '🍶', whey: '🥤', palta: '🥑', aceite: '🫒', almendras: '🌰', chia: '🌱',
  fresas: '🍓', platano: '🍌', papaya: '🥭', manzana: '🍎',
  lechuga: '🥬', tomate: '🍅', brocoli: '🥦', zanahoria: '🥕', pepino: '🥒', limon: '🍋', miel: '🍯', canchita: '🍿',
};

const BASE_FOODS = Object.fromEntries(Object.entries(FOOD_ROWS).map(([id, r]) => [id, {
  id, name: r[0], group: r[1], kcal: r[2], p: r[3], c: r[4], f: r[5], fib: r[6],
  unit: r[7] || null, unitG: r[8] || null,
}]));

/* Tipos de día: orden, nombre y hora de cada comida.
   Las comidas no cambian, solo se mueven alrededor del entreno:
   comida completa 2.5–3 h antes, snack 45–60 min antes, proteína dentro de las 2 h después. */
const DAY_TYPES = {
  noche: {
    label: 'Gym 9:30 p.m.', short: 'Gym noche', seg: 'Noche', gym: true,
    slots: [
      ['A', 'Desayuno', '9:30 a.m.'],
      ['B', 'Almuerzo', '2:00 p.m.'],
      ['C', 'Comida pre-entreno', '6:30–7:00 p.m.'],
      ['D', 'Snack pre-entreno', '8:30 p.m.'],
      ['E', 'Post-entreno', '11:00 p.m.'],
    ],
  },
  tarde: {
    label: 'Gym 4:00 p.m. + clase 7–11 p.m.', short: 'Gym tarde', seg: 'Tarde', gym: true,
    slots: [
      ['A', 'Desayuno', '9:30 a.m.'],
      ['B', 'Almuerzo (pre-entreno)', '1:00–1:30 p.m.'],
      ['D', 'Snack pre-entreno', '3:00–3:15 p.m.'],
      ['C', 'Post-entreno', '6:00–6:30 p.m.'],
      ['E', 'Al terminar la clase', '11:00 p.m.'],
    ],
  },
  manana: {
    label: 'Gym 8:30 a.m.', short: 'Gym mañana', seg: 'Mañana', gym: true,
    slots: [
      ['D', 'Snack pre-entreno', '7:30–7:45 a.m.'],
      ['A', 'Desayuno (post-entreno)', '10:15 a.m.'],
      ['B', 'Almuerzo', '2:00–3:00 p.m.'],
      ['C', 'Comida de la tarde', '6:00 p.m.'],
      ['E', 'Cena', '11:00 p.m.'],
    ],
  },
  descanso: {
    label: 'Sin gym', short: 'Descanso', seg: 'Descanso', gym: false,
    slots: [
      ['A', 'Desayuno', '9:30 a.m.'],
      ['B', 'Almuerzo', '2:00 p.m.'],
      ['C', 'Comida de la tarde', '6:30 p.m.'],
      ['D', 'Snack', '8:30 p.m.'],
      ['E', 'Cena', '11:00 p.m.'],
    ],
  },
};

const SLOT_NOTES = {
  A: 'Avena cocida con la leche y canela. Huevos revueltos.',
  B: 'Ensalada con limón.',
  C: 'Pesos en cocido.',
  D: 'Carbos rápidos, sin fibra.',
  E: 'Scoop en 250–300 ml de agua. Si entrenas de noche, tómalo al salir del gym y el yogur al llegar a casa.',
};

const MEAL_A = [['avena', 50], ['leche', 200], ['chia', 10], ['huevo', 100], ['fresas', 100]];
const MEAL_B_LENTEJAS = [['pollo', 130], ['lentejas', 150], ['lechuga', 100], ['tomate', 100], ['limon', 15], ['palta', 50], ['aceite', 5]];
const MEAL_B_PAPA = [['pollo', 130], ['papa', 200], ['lechuga', 100], ['tomate', 100], ['limon', 15], ['palta', 50], ['aceite', 5]];
const MEAL_C_TILAPIA = [['tilapia', 150], ['papa', 250], ['brocoli', 100], ['zanahoria', 100], ['aceite', 5]];
const MEAL_C_AZUL = [['jurel', 150], ['papa', 250], ['brocoli', 100], ['zanahoria', 100]];
const MEAL_D = [['platano', 120], ['galleta', 18]];
const MEAL_E = [['whey', 30], ['yogur', 150], ['almendras', 15]];

/* Semana: lentejas en 4 almuerzos (2 tandas) y papa en los otros 3;
   tilapia 5 días y pescado azul 2 (ese día sin aceite en esa comida).
   Lunes y viernes: día libre, gym 4–5:30 p.m. y clase 7–11 p.m. */
const WEEK_SETUP = [
  // [día, tipo, almuerzo, comida C]
  ['lun', 'tarde',    'lentejas', 'tilapia'],
  ['mar', 'noche',    'lentejas', 'azul'],
  ['mie', 'descanso', 'papa',     'tilapia'],
  ['jue', 'noche',    'lentejas', 'tilapia'],
  ['vie', 'tarde',    'lentejas', 'tilapia'],
  ['sab', 'descanso', 'papa',     'azul'],
  ['dom', 'descanso', 'papa',     'tilapia'],
];

const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DAY_SHORT = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

function buildDefaultPlan() {
  const toItems = rows => rows.map(([f, g]) => ({ f, g }));
  return WEEK_SETUP.map(([, type, lunch, fish]) => ({
    type,
    meals: {
      A: { items: toItems(MEAL_A), note: SLOT_NOTES.A },
      B: { items: toItems(lunch === 'papa' ? MEAL_B_PAPA : MEAL_B_LENTEJAS), note: SLOT_NOTES.B },
      C: {
        items: toItems(fish === 'azul' ? MEAL_C_AZUL : MEAL_C_TILAPIA),
        note: fish === 'azul' ? 'Pescado azul (omega-3 y vitamina D): sin aceite en esta comida.' : SLOT_NOTES.C,
      },
      D: { items: toItems(MEAL_D), note: SLOT_NOTES.D },
      E: { items: toItems(MEAL_E), note: SLOT_NOTES.E },
    },
  }));
}

const DEFAULT_GOALS = { kcal: 2015, p: 178, c: 218, f: 54, fib: 45, water: 3000, waterGym: 750 };
const DEFAULT_PROFILE = { height: 1.78, start: 82, target: 79 };

/* Lista de compras semanal (cantidades en crudo, como se compran), por zonas del supermercado.
   [id, dibujo, nombre, cantidad]. El id es fijo: con él se guarda lo ya marcado, no lo cambies ni lo reutilices. */
const SHOPPING = [
  ['Carnes, huevos y lácteos', [
    ['0.0', '🍗', 'Pechuga de pollo', '1.25 kg, sin piel'],
    ['0.1', '🐟', 'Filete de tilapia', '1 kg'],
    ['0.2', '🐟', 'Jurel o bonito', '400 g, en filete'],
    ['0.3', '🥚', 'Huevos', '14'],
    ['1.0', '🍶', 'Yogur griego', '1.05 kg, sin azúcar'],
    ['1.1', '🥛', 'Leche', '1.5 L, descremada'],
  ]],
  ['Frutas y verduras', [
    ['2.0', '🥔', 'Papa blanca', '2.5–3 kg'],
    ['3.0', '🥦', 'Brócoli', '2 cabezas (700 g)'],
    ['3.1', '🥕', 'Zanahoria', '6–7 (700 g)'],
    ['3.2', '🍅', 'Tomate', '6 (700 g)'],
    ['3.3', '🥬', 'Lechuga', '2'],
    ['3.4', '🍋', 'Limón', '6–8'],
    ['4.0', '🍌', 'Plátano de seda', '7'],
    ['4.1', '🍓', 'Fresas', '700 g'],
    ['5.0', '🥑', 'Palta', '3, no todas maduras'],
    ['7.1', '🥒', 'Pepino', 'Opcional'],
  ]],
  ['Abarrotes', [
    ['2.1', '🍲', 'Lentejas secas', '250 g'],
    ['2.2', '🥣', 'Avena en hojuelas', '350 g'],
    ['2.3', '🍘', 'Galletas de arroz', '14 (1 paquete)'],
    ['5.1', '🌰', 'Almendras', '105 g'],
    ['6.0', '🌱', 'Chía', '70 g'],
    ['6.1', '🫒', 'Aceite de oliva', '70 ml'],
    ['6.2', '🪵', 'Canela', 'Si te falta'],
    ['6.3', '🧂', 'Sal yodada', 'Si te falta'],
  ]],
  ['Suplementos', [
    ['6.4', '🥤', 'Whey', '7 scoops (210 g)'],
    ['7.0', '💪', 'Creatina', 'Opcional'],
  ]],
];

/* Reglas para ajustar cada 2 semanas. */
const ADJUST_RULES = [
  { id: 'ok',    when: 'Bajas 0.5–0.8 kg/semana y la fuerza se mantiene', todo: 'Sigue igual' },
  { id: 'fast',  when: 'Bajas más de 1 kg/semana, tienes mucha hambre o pierdes fuerza', todo: '+150 kcal de carbos antes del entreno (2 galletas de arroz y 100 g de papa más)' },
  { id: 'stall', when: '3 semanas sin cambios en peso ni cintura', todo: '−130 kcal: quita las almendras y 1 cdta de aceite' },
];

const HABITS = [
  ['creatina', 'Creatina 3–5 g'],
  ['sol', 'Sol 10–15 min'],
  ['cafe', 'Café solo hasta las 2 p.m.'],
  ['sueno', 'Dormir 7 h o más'],
];

if (typeof module !== 'undefined') {
  module.exports = { GROUPS, BASE_FOODS, DAY_TYPES, buildDefaultPlan, DEFAULT_GOALS, SHOPPING, WEEK_SETUP };
}
