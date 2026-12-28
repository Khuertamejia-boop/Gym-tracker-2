'use strict';

/* ================= Utilidades ================= */
const KEY = 'misMacros.v1';
const APP_VERSION = 7; // igual que VERSION en sw.js
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const LIQUID = new Set(['leche', 'limon']);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fmt = n => Math.round(n).toLocaleString('en-US');
const fmt1 = n => (Math.round(n * 10) / 10).toFixed(1);
const signed = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };

function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
function wdOf(s) { return (parseYmd(s).getDay() + 6) % 7; }
function mondayOf(s) { return addDays(s, -wdOf(s)); }
const todayStr = () => ymd(new Date());
function prettyDate(s) { const d = parseYmd(s); return `${DAY_NAMES[wdOf(s)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; }
function shortDate(s) { const d = parseYmd(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; }
function plural(u, n) {
  if (n === 1) return u;
  if (u === 'scoop') return 'scoops';
  return /[aeiouáéíóú]$/i.test(u) ? u + 's' : u + 'es';
}

const ICON = {
  check: '<svg class="i" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  chevL: '<svg class="i" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  chevR: '<svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  gear: '<svg class="i" viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  drop: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3.5c3 3.6 6 7 6 10.2a6 6 0 0 1-12 0c0-3.2 3-6.6 6-10.2z"/></svg>',
  gym: '<svg class="i" viewBox="0 0 24 24"><path d="M6.5 7.5v9M17.5 7.5v9M3.5 10v4M20.5 10v4M6.5 12h11"/></svg>',
  rest: '<svg class="i" viewBox="0 0 24 24"><path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
};

/* ================= Estado ================= */
function fresh() {
  return {
    v: 3,
    goals: { ...DEFAULT_GOALS },
    profile: { ...DEFAULT_PROFILE },
    plan: buildDefaultPlan(),
    custom: {},
    log: {},
    weights: [],
    waist: [],
    shop: {},
  };
}
// Pone al día los datos guardados por versiones anteriores.
function upgrade(s) {
  if (s.v >= 3) return s;
  if (s.v < 2) upgradeWhey(s);
  // v3: el check pasa de la comida a cada alimento
  for (const d of Object.values(s.log)) for (const [k, m] of Object.entries(d.meals)) {
    m.items.forEach(i => { i.done = k === 'X' || !!m.done; });
    delete m.done;
  }
  s.v = 3;
  return s;
}
// v2 (27-12-2026): 1 scoop diario de whey en la última comida; salen las 3 claras y 100 g de yogur.
// Respeta lo que el usuario haya cambiado, los días pasados y las comidas ya marcadas.
function upgradeWhey(s) {
  const addWhey = meals => {
    if (Object.values(meals).some(m => m.items.some(i => i.f === 'whey'))) return;
    const { A, E } = meals;
    if (!E || E.done) return;
    const y = E.items.find(i => i.f === 'yogur' && i.g === 250);
    if (y) y.g = 150;
    E.items.unshift({ f: 'whey', g: 30 });
    if (/^Yogur con ≥9 g/.test(E.note || '')) E.note = SLOT_NOTES.E;
    if (A && !A.done) A.items = A.items.filter(i => !(i.f === 'clara' && i.g === 99));
  };
  s.plan.forEach(d => addWhey(d.meals));
  for (const [date, d] of Object.entries(s.log)) if (date >= todayStr()) addWhey(d.meals);
  if (s.goals.p === 174) s.goals.p = DEFAULT_GOALS.p;
  if (s.goals.c === 219) s.goals.c = DEFAULT_GOALS.c;
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw), f = fresh();
      return upgrade({ ...f, v: 1, ...s, goals: { ...f.goals, ...s.goals }, profile: { ...f.profile, ...s.profile } });
    }
  } catch (e) { /* datos dañados: empezar de cero */ }
  return fresh();
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('No se pudo guardar en este dispositivo'); }
}

const UI = { view: 'hoy', date: todayStr(), lastToday: todayStr() };
let SH = null; // hoja inferior abierta

/* ================= Alimentos y totales ================= */
function food(id) {
  return BASE_FOODS[id] || S.custom[id] || { id, name: 'Alimento', group: 'otros', kcal: 0, p: 0, c: 0, f: 0, fib: 0 };
}
function allFoods() { return [...Object.values(BASE_FOODS), ...Object.values(S.custom)]; }
function macrosOf(items) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, fib: 0 };
  for (const it of items) {
    const x = food(it.f), k = it.g / 100;
    t.kcal += x.kcal * k; t.p += x.p * k; t.c += x.c * k; t.f += x.f * k; t.fib += (x.fib || 0) * k;
  }
  return t;
}
function unitOf(id) { return LIQUID.has(id) ? 'ml' : 'g'; }
function portionLabel(it) {
  const x = food(it.f);
  if (x.unit && x.unitG) {
    const u = it.g / x.unitG, n = Math.round(u);
    if (n >= 1 && Math.abs(u - n) < 0.05) return `${n} ${plural(x.unit, n)} · ${fmt(it.g)} g`;
  }
  return `${fmt(it.g)} ${unitOf(it.f)}`;
}

/* ================= Días ================= */
function dayFromPlan(wd) {
  const p = S.plan[wd], meals = {};
  for (const k of Object.keys(p.meals)) meals[k] = clone(p.meals[k]);
  meals.X = { items: [] };
  return { type: p.type, meals, water: 0, habits: {} };
}
function getDay(date) { return S.log[date] || dayFromPlan(wdOf(date)); }
function editDay(date) {
  if (!S.log[date]) S.log[date] = dayFromPlan(wdOf(date));
  return S.log[date];
}
function slotsOf(type) { return DAY_TYPES[type].slots.map(([k, name, time]) => ({ k, name, time })); }
function dayTotals(day, onlyDone) {
  let items = [];
  for (const m of Object.values(day.meals)) items = items.concat(onlyDone ? m.items.filter(i => i.done) : m.items);
  return macrosOf(items);
}
function waterGoal(type) { return S.goals.water + (DAY_TYPES[type].gym ? S.goals.waterGym : 0); }
function mealsFor(ctx, write) { return (write ? editDay(ctx.date) : getDay(ctx.date)).meals; }
function slotName(ctx, k) {
  if (k === 'X') return 'Extras';
  const s = slotsOf(getDay(ctx.date).type).find(x => x.k === k);
  return s ? s.name : '';
}
const everyDay = date => { const n = DAY_NAMES[wdOf(date)].toLowerCase(); return `todos los ${n.endsWith('s') ? n : n + 's'}`; };
// Deja una comida (o el tipo de día) igual en el plan de ese día de la semana.
function repeatMeal(ctx, slot) {
  S.plan[wdOf(ctx.date)].meals[slot].items = mealsFor(ctx)[slot].items.map(({ f, g }) => ({ f, g }));
}

/* ================= Componentes ================= */
function bar(v, goal) {
  const pct = Math.min(100, goal ? (v / goal) * 100 : 0);
  return `<div class="bar${goal && v > goal * 1.05 ? ' over' : ''}"><i style="width:${pct}%"></i></div>`;
}
function arc(v, goal) {
  const pct = Math.min(100, goal ? (v / goal) * 100 : 0), d = 'M14 88 A176 176 0 0 1 286 88';
  return `<div class="arc${goal && v > goal * 1.05 ? ' over' : ''}"><svg viewBox="0 14 300 86" aria-hidden="true">
      <path class="t" d="${d}"/>${pct > 0 ? `<path class="v" d="${d}" pathLength="100" stroke-dasharray="${pct.toFixed(1)} 200"/>` : ''}</svg>
    <p class="sum-k arc-in"><b>${fmt(v)}</b> / ${fmt(goal)} kcal</p></div>`;
}
function header(title, extra) {
  return `<header class="top"><h1>${esc(title)}</h1><div class="top-r">${extra || ''}
    <button class="icon-btn" data-act="settings" aria-label="Ajustes">${ICON.gear}</button></div></header>`;
}
// «Avena en hojuelas (seca)» → nombre + aclaración en gris
function nameHTML(x) {
  const m = /^(.*?) \((.*)\)$/.exec(x.name);
  return m ? `${esc(m[1])}<small>${esc(m[2])}</small>` : esc(x.name);
}
const emojiOf = x => FOOD_EMOJI[x.id] || GROUPS[x.group].emoji;
// Solo las notas que cambian lo que haces
function noteOf(k, items) {
  const has = f => items.some(i => i.f === f);
  if (k === 'A' && has('avena') && has('leche')) return 'Cocina la avena con la leche y canela.';
  if (k === 'C' && has('jurel') && !has('aceite')) return 'Hoy toca pescado azul: va sin aceite.';
  if (k === 'E' && has('whey')) return 'Mezcla el scoop en 250–300 ml de agua.';
  return '';
}
function mealCard(slot, meal) {
  const t = macrosOf(meal.items), n = meal.items.length, all = n > 0 && meal.items.every(i => i.done);
  const items = meal.items.map((it, i) => {
    const x = food(it.f);
    return `<div class="item">
      <button class="it-main" data-act="item" data-slot="${slot.k}" data-i="${i}">
        <span class="it-ic" aria-hidden="true">${emojiOf(x)}</span>
        <span class="it-name">${nameHTML(x)}</span>
        <span class="it-q">${portionLabel(it)}<small>${fmt(x.kcal * it.g / 100)} kcal</small></span></button>
      <button class="chk${it.done ? ' on' : ''}" data-act="check" data-slot="${slot.k}" data-i="${i}" aria-pressed="${!!it.done}" aria-label="Comí ${esc(x.name)}"><i>${ICON.check}</i></button>
    </div>`;
  }).join('');
  const note = noteOf(slot.k, meal.items);
  const [, title, when] = /^(.*?)(?: \((.*)\))?$/.exec(slot.name); // «Almuerzo (pre-entreno)»
  return `<section class="card meal" data-meal="${slot.k}">
    <header class="meal-h"><h3>${esc(title)}</h3>
      ${n ? `<button class="all${all ? ' on' : ''}" data-act="done" data-slot="${slot.k}">${all ? 'Listo' : 'Marcar todo'}</button>` : ''}</header>
    <p class="meal-s">${slot.time ? `${esc(slot.time)}${when ? `, ${esc(when)}` : ''} · ` : ''}${n ? `<b>${fmt(t.kcal)} kcal</b>` : 'Lo que comas fuera del plan'}</p>
    ${n ? `<p class="meal-m">${fmt(t.p)} g proteína · ${fmt(t.c)} g carbos · ${fmt(t.f)} g grasas</p>` : ''}
    ${items}
    ${note ? `<p class="note">${esc(note)}</p>` : ''}
    <button class="plus" data-act="add" data-slot="${slot.k}" aria-label="Agregar alimento a ${esc(slot.name)}">${ICON.plus}</button>
  </section>`;
}

/* ================= Vistas ================= */
const VIEWS = {};

VIEWS.hoy = () => {
  const day = getDay(UI.date), type = DAY_TYPES[day.type], t = todayStr();
  const title = UI.date === t ? 'Hoy' : UI.date === addDays(t, -1) ? 'Ayer' : UI.date === addDays(t, 1) ? 'Mañana' : DAY_NAMES[wdOf(UI.date)];
  let h = header(title, `<button class="pill" data-act="daytype" aria-label="Tipo de día: ${esc(type.label)}">${type.gym ? ICON.gym : ICON.rest}${esc(type.gym ? type.short : type.seg)}</button>`);

  // Semana
  const mon = mondayOf(UI.date);
  h += `<div class="week"><button class="wk-nav" data-act="week" data-n="-7" aria-label="Semana anterior">${ICON.chevL}</button><div class="wk-days">`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), any = dayTotals(getDay(d), true).kcal > 0;
    h += `<button class="wk-day${d === UI.date ? ' sel' : ''}${d === t ? ' today' : ''}" data-act="date" data-d="${d}" aria-label="${prettyDate(d)}">
      <span>${DAY_SHORT[i]}</span><b>${parseYmd(d).getDate()}</b><i class="${any ? 'on' : ''}"></i></button>`;
  }
  h += `</div><button class="wk-nav" data-act="week" data-n="7" aria-label="Semana siguiente">${ICON.chevR}</button></div>`;

  // Resumen
  const e = dayTotals(day, true), g = S.goals, left = Math.round(g.kcal - e.kcal);
  const mac = (l, v, goal) => `<div><span>${l}</span><b>${fmt(v)} / ${fmt(goal)}<small> g</small></b>${bar(v, goal)}</div>`;
  h += `<section class="card summary">
    ${arc(e.kcal, g.kcal)}
    <p class="sum-l">${left >= 0 ? `Te quedan <b>${fmt(left)} kcal</b>` : `Te pasaste por <b>${fmt(-left)} kcal</b>`}</p>
    <div class="macros">${mac('Proteína', e.p, g.p)}${mac('Carbos', e.c, g.c)}${mac('Grasas', e.f, g.f)}</div>
  </section>`;
  const mini = (l, v, goal) => `<div><span>${l}</span><b>${fmt(v)} / ${fmt(goal)}</b>${bar(v, goal)}</div>`;
  $('#mini').innerHTML = `<div class="mini-in">${mini('kcal', e.kcal, g.kcal)}${mini('Proteína', e.p, g.p)}${mini('Carbos', e.c, g.c)}${mini('Grasas', e.f, g.f)}</div>`;

  for (const slot of slotsOf(day.type)) h += mealCard(slot, day.meals[slot.k]);
  h += mealCard({ k: 'X', name: 'Extras', time: '' }, day.meals.X || { items: [] });

  // Agua y hábitos
  h += `<section class="card"><div class="water"><div><h3>Agua</h3><p><b>${litros(day.water)}</b> de ${litros(waterGoal(day.type))} L</p></div>
      <button class="round" data-act="water" data-n="-250" aria-label="Quitar un vaso">−</button>
      <button class="round add" data-act="water" data-n="250" aria-label="Agregar un vaso de 250 ml">+</button></div>
    ${bar(day.water || 0, waterGoal(day.type)).replace(' over', '')}
    <div class="chips">${HABITS.map(([k, l]) => `<button class="chip${day.habits && day.habits[k] ? ' on' : ''}" data-act="habit" data-k="${k}">${ICON.check}${esc(l)}</button>`).join('')}</div>
  </section>`;

  if (S.log[UI.date]) h += `<button class="link center-link" data-act="resetday">Reiniciar este día</button>`;
  return h;
};
const litros = ml => String(Math.round((ml || 0) / 10) / 100);

VIEWS.compras = () => {
  let total = 0, done = 0, body = '';
  SHOPPING.forEach(([group, items], gi) => {
    body += `<h2 class="sec">${esc(group)}</h2><section class="card list">`;
    items.forEach((text, ii) => {
      const id = `${gi}.${ii}`, on = !!S.shop[id];
      const cut = text.indexOf(': ');
      const name = cut > 0 ? text.slice(0, cut) : text, qty = cut > 0 ? text.slice(cut + 2) : '';
      total++; if (on) done++;
      body += `<button class="li${on ? ' on' : ''}" data-act="shop" data-id="${id}"><span class="box">${ICON.check}</span>
        <span class="li-t"><b>${esc(name)}</b>${qty ? `<small>${esc(qty)}</small>` : ''}</span></button>`;
    });
    body += '</section>';
  });
  const pct = total ? (done / total) * 100 : 0;
  let h = header('Compras');
  h += `<section class="card shop-sum"><div class="row-h"><h3>${done} de ${total} listos</h3>
      <button class="link" data-act="shopreset">Desmarcar todo</button></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <p class="note">Para 7 días. Pesos en crudo, como se compran.</p>
  </section>`;
  return h + body;
};

function sortedWeights() { return [...S.weights].sort((a, b) => (a.d < b.d ? -1 : 1)); }
function avgWindow(arr, end, n, key = 'kg') {
  const start = addDays(end, -n);
  const v = arr.filter(x => x.d > start && x.d <= end).map(x => x[key]);
  return v.length ? { avg: v.reduce((a, b) => a + b, 0) / v.length, n: v.length } : null;
}
function adjustStatus() {
  const ws = sortedWeights(), t = todayStr();
  const w0 = avgWindow(ws, t, 7), w1 = avgWindow(ws, addDays(t, -7), 7), w3 = avgWindow(ws, addDays(t, -21), 7);
  if (!w0 || !w1 || w0.n < 2 || w1.n < 2) {
    return { id: null, msg: 'Pésate al menos 2 mañanas por semana durante 2 semanas para ver qué ajustar.' };
  }
  const loss = Math.round((w1.avg - w0.avg) * 10) / 10; // positivo = bajaste
  if (loss > 1) return { id: 'fast', msg: `Bajaste ${fmt1(loss)} kg en la última semana.` };
  if (w3 && w3.n >= 2 && Math.abs(w3.avg - w0.avg) < 0.3) {
    const wa = [...S.waist].sort((a, b) => (a.d < b.d ? -1 : 1));
    const last = wa[wa.length - 1], old = [...wa].reverse().find(x => x.d <= addDays(t, -14));
    const waistDown = last && old && old.cm - last.cm >= 0.5;
    if (!waistDown) return { id: 'stall', msg: 'Tu peso casi no se movió en 3 semanas.' };
  }
  if (loss >= 0.5 && loss <= 0.8) return { id: 'ok', msg: `Bajaste ${fmt1(loss)} kg en la última semana.` };
  return { id: null, msg: `Cambio en la última semana: ${signed(-loss)} kg. Sigue el plan y vuelve a revisar en 2 semanas.` };
}
function weightChart(ws) {
  if (ws.length < 2) return '<p class="empty">Registra al menos 2 pesadas para ver la gráfica.</p>';
  const W = 340, H = 170, L = 30, R = 10, T = 12, B = 22;
  const t0 = parseYmd(ws[0].d).getTime(), t1 = Math.max(parseYmd(ws[ws.length - 1].d).getTime(), t0 + 864e5);
  const target = S.profile.target;
  const vals = ws.map(w => w.kg);
  let lo = Math.min(...vals, target) - 0.5, hi = Math.max(...vals) + 0.5;
  if (hi - lo < 2) { const m = (hi + lo) / 2; lo = m - 1; hi = m + 1; }
  const x = d => L + ((parseYmd(d).getTime() - t0) / (t1 - t0)) * (W - L - R);
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  // promedio móvil de 7 días en cada pesada
  const avg = ws.map(w => ({ d: w.d, kg: avgWindow(ws, w.d, 7).avg }));
  const path = avg.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)},${y(p.kg).toFixed(1)}`).join('');
  const ticks = [lo + 0.5, (lo + hi) / 2, hi - 0.5].map(v => Math.round(v * 2) / 2);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Peso en el tiempo">
    ${ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${v.toFixed(1)}</text>`).join('')}
    <line x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}" stroke="var(--accent)" stroke-dasharray="4 4" stroke-width="1.5"/>
    <text x="${W - R}" y="${y(target) - 5}" text-anchor="end" style="fill:var(--accent);font-weight:600">Meta ${fmt1(target)}</text>
    ${ws.map(w => `<circle cx="${x(w.d).toFixed(1)}" cy="${y(w.kg).toFixed(1)}" r="2.6" fill="var(--ink3)"/>`).join('')}
    <path d="${path}" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <text x="${L}" y="${H - 6}">${shortDate(ws[0].d)}</text>
    <text x="${W - R}" y="${H - 6}" text-anchor="end">${shortDate(ws[ws.length - 1].d)}</text>
  </svg>`;
}

VIEWS.progreso = () => {
  const ws = sortedWeights(), t = todayStr(), pr = S.profile;
  const w0 = avgWindow(ws, t, 7), w1 = avgWindow(ws, addDays(t, -7), 7);
  const current = w0 ? w0.avg : ws.length ? ws[ws.length - 1].kg : pr.start;
  const change = w0 && w1 ? w0.avg - w1.avg : null;
  const left = Math.max(0, current - pr.target);
  const pct = pr.start > pr.target ? Math.max(0, Math.min(100, ((pr.start - current) / (pr.start - pr.target)) * 100)) : 0;
  const st = adjustStatus();

  let h = header('Progreso');
  h += `<section class="card">
    <div class="stat-big"><div><b>${fmt1(current)}<small>kg</small></b><p class="lbl">${w0 ? `Promedio de ${w0.n} pesada${w0.n > 1 ? 's' : ''} (7 días)` : ws.length ? 'Última pesada' : 'Peso inicial'}</p></div>
      ${change !== null ? `<span class="delta${change < 0 ? ' good' : ''}">${signed(change)} kg esta semana</span>` : ''}</div>
    <div class="goal-row"><span>Meta ${fmt1(pr.target)} kg</span><span>${left > 0 ? `Faltan ${fmt1(left)} kg` : '¡Meta alcanzada!'}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
  </section>`;

  h += `<section class="card"><div class="row-h"><h3>Peso</h3><span>en ayunas</span></div>
    ${weightChart(ws)}
    <div class="form-row">
      <input class="field" id="w-kg" type="text" inputmode="decimal" autocomplete="off" placeholder="kg" aria-label="Peso en kg">
      <input class="field date" id="w-date" type="date" value="${t}" max="${t}" aria-label="Fecha">
      <button class="btn" data-act="addw">Guardar</button>
    </div>
    <p class="note">Pésate 3–4 mañanas por semana y guíate por el promedio.</p>
    ${ws.length ? `<div class="hist">${ws.slice(-6).reverse().map(w => `<div class="hist-row"><span>${prettyDate(w.d)}</span><b>${fmt1(w.kg)} kg</b>
      <button data-act="delw" data-d="${w.d}" aria-label="Borrar">${ICON.x}</button></div>`).join('')}</div>` : ''}
  </section>`;

  const wa = [...S.waist].sort((a, b) => (a.d < b.d ? -1 : 1));
  const lw = wa[wa.length - 1], pw = wa[wa.length - 2];
  h += `<section class="card"><div class="row-h"><h3>Cintura</h3><span>${lw ? `<b>${fmt1(lw.cm)} cm</b>${pw ? ` · ${signed(lw.cm - pw.cm)} cm` : ''}` : 'cada 2 semanas'}</span></div>
    <div class="form-row">
      <input class="field" id="c-cm" type="text" inputmode="decimal" placeholder="cm" aria-label="Cintura en cm">
      <input class="field date" id="c-date" type="date" value="${t}" max="${t}" aria-label="Fecha">
      <button class="btn" data-act="addwaist">Guardar</button>
    </div>
    <p class="note">A la altura del ombligo, cada 2 semanas.</p>
    ${wa.length ? `<div class="hist">${wa.slice(-4).reverse().map(w => `<div class="hist-row"><span>${prettyDate(w.d)}</span><b>${fmt1(w.cm)} cm</b>
      <button data-act="delwaist" data-d="${w.d}" aria-label="Borrar">${ICON.x}</button></div>`).join('')}</div>` : ''}
  </section>`;

  const hit = ADJUST_RULES.find(r => r.id === st.id);
  h += `<section class="card"><div class="row-h"><h3>¿Ajusto mi plan?</h3></div>
    <p class="status">${esc(st.msg)}</p>
    ${hit ? `<div class="rule hit"><b>${esc(hit.todo)}</b></div>` : ''}
    <details><summary>Ver todas las reglas</summary>
      ${ADJUST_RULES.map(r => `<div class="rule"><p>${esc(r.when)}</p><b>${esc(r.todo)}</b></div>`).join('')}</details>
  </section>`;
  return h;
};

function render() {
  $('#view').innerHTML = VIEWS[UI.view]();
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.view === UI.view));
  updateMini();
}

// Resumen fijo arriba cuando la tarjeta grande sale de la pantalla
function updateMini() {
  const c = $('.summary');
  $('#mini').classList.toggle('show', !!c && c.getBoundingClientRect().bottom < 60);
}
window.addEventListener('scroll', updateMini, { passive: true });

/* ================= Hojas inferiores ================= */
function openSheet(html) {
  const w = $('#sheet');
  w.innerHTML = `<div class="sheet-bg" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  w.classList.add('open');
  document.body.classList.add('noscroll');
  requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('in')));
}
function setSheet(html) {
  const s = $('#sheet .sheet');
  if (!s) return openSheet(html);
  s.innerHTML = `<div class="grab"></div>${html}`;
  s.scrollTop = 0;
}
function closeSheet() {
  const w = $('#sheet');
  w.classList.remove('in');
  document.body.classList.remove('noscroll');
  SH = null;
  setTimeout(() => { if (!SH) { w.classList.remove('open'); w.innerHTML = ''; if (updatePending) applyUpdate(); } }, 230);
}

// --- Editar / agregar un alimento ---
function swapOptions(fid, g) {
  const x = food(fid), key = GROUPS[x.group].match;
  const base = (key === 'kcal' ? x.kcal : x[key]) * g / 100;
  if (!base) return [];
  return allFoods()
    .filter(y => y.group === x.group && y.id !== fid && (key === 'kcal' ? y.kcal : y[key]) > 0)
    .map(y => {
      let ng = base / (key === 'kcal' ? y.kcal : y[key]) * 100;
      if (y.unit && y.unitG && Math.abs(Math.round(ng / y.unitG) * y.unitG - ng) <= y.unitG * 0.35 && ng >= y.unitG * 0.65) ng = Math.round(ng / y.unitG) * y.unitG;
      else ng = Math.max(5, Math.round(ng / 5) * 5);
      return { y, g: ng, m: macrosOf([{ f: y.id, g: ng }]) };
    });
}
function itemMacrosHTML() {
  const m = macrosOf([{ f: SH.f, g: SH.g || 0 }]);
  return `<div><b>${fmt(m.kcal)}</b><span>kcal</span></div><div><b>${fmt1(m.p)}</b><span>proteína</span></div>
    <div><b>${fmt1(m.c)}</b><span>carbos</span></div><div><b>${fmt1(m.f)}</b><span>grasas</span></div>`;
}
function swapsHTML() {
  const cur = macrosOf([{ f: SH.f, g: SH.g || 0 }]).kcal;
  const key = GROUPS[food(SH.f).group].match;
  const what = { p: 'la misma proteína', c: 'los mismos carbos', f: 'la misma grasa', kcal: 'las mismas kcal' }[key];
  const opts = swapOptions(SH.f, SH.g || 0);
  if (!opts.length) return '';
  return `<h3 class="sh-sec">Cambiar por</h3><p class="sh-sub">Con ${what}</p>
    ${opts.map(o => `<button class="swap" data-act="swap" data-f="${o.y.id}" data-g="${o.g}">
      <span>${emojiOf(o.y)} ${esc(o.y.name)}<small>${portionLabel({ f: o.y.id, g: o.g })}</small></span>
      <em>${fmt(o.m.kcal)} kcal<br>${signed(Math.round(o.m.kcal - cur), 0)}</em></button>`).join('')}`;
}
function repeatRow(text) {
  return `<button class="rep${SH.rep ? ' on' : ''}" data-act="rep" role="switch" aria-checked="${!!SH.rep}"><span>${esc(text)}</span><i></i></button>`;
}
function renderItemSheet() {
  const x = food(SH.f), adding = SH.mode === 'add';
  const units = x.unit && x.unitG
    ? `<div class="chips">${[1, 2, 3, 4].map(n => `<button class="chip" data-act="qunit" data-n="${n}">${n} ${plural(x.unit, n)}</button>`).join('')}</div>` : '';
  setSheet(`
    <div class="sh-head"><div><h2>${emojiOf(x)} ${esc(x.name)}</h2><p>${esc(slotName(SH.ctx, SH.slot))}</p></div></div>
    <div class="qty"><button data-act="qstep" data-n="-1" aria-label="Menos">−</button>
      <label><input id="qty" type="text" inputmode="decimal" value="${SH.g}" aria-label="Cantidad"><span>${unitOf(SH.f)}</span></label>
      <button data-act="qstep" data-n="1" aria-label="Más">+</button></div>
    ${units}
    <div class="sh-macros" id="shm">${itemMacrosHTML()}</div>
    ${SH.slot === 'X' ? '' : repeatRow(`Dejar esta comida así ${everyDay(SH.ctx.date)}`)}
    <div class="sh-actions">
      ${adding ? '<button class="btn soft" data-act="backlist">Volver</button>' : '<button class="btn soft" data-act="remove" style="color:var(--danger)">Quitar</button>'}
      <button class="btn" data-act="saveitem">${adding ? 'Agregar' : 'Guardar'}</button>
    </div>
    <div id="shs">${adding ? '' : swapsHTML()}</div>`);
}
function refreshItemParts() {
  const m = $('#shm'); if (m) m.innerHTML = itemMacrosHTML();
  const s = $('#shs'); if (s && SH.mode !== 'add') s.innerHTML = swapsHTML();
}
function openItem(ctx, slot, i) {
  const it = mealsFor(ctx)[slot].items[i];
  SH = { kind: 'item', mode: 'edit', ctx, slot, i, f: it.f, g: it.g };
  openSheet(''); renderItemSheet();
}
function openAdd(ctx, slot) {
  SH = { kind: 'add', ctx, slot, q: '' };
  openSheet(''); renderAddSheet();
}
function addListHTML(q) {
  const qq = q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let h = '';
  for (const [gk, gv] of Object.entries(GROUPS)) {
    const list = allFoods().filter(f => f.group === gk && (!qq || f.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(qq)));
    if (!list.length) continue;
    h += `<p class="grp">${gv.name}</p>` + list.map(f => `<button class="pick" data-act="pick" data-f="${f.id}">
      <span>${emojiOf(f)} ${esc(f.name)}<small>${fmt(f.kcal)} kcal por 100 ${unitOf(f.id)}</small></span>${ICON.plus}</button>`).join('');
  }
  return h || '<p class="empty">No hay resultados. Puedes crearlo abajo.</p>';
}
function renderAddSheet() {
  setSheet(`
    <div class="sh-head"><div><h2>Agregar alimento</h2><p>${esc(slotName(SH.ctx, SH.slot))}</p></div></div>
    <div class="search"><input class="field" id="q" type="search" placeholder="Buscar: pollo, papa, yogur…" value="${esc(SH.q)}" autocomplete="off"></div>
    <div id="al">${addListHTML(SH.q)}</div>
    <div class="sep"></div>
    <button class="btn soft" data-act="newfood">${ICON.plus}Crear alimento</button>`);
}
function renderNewFood() {
  setSheet(`
    <div class="sh-head"><div><h2>Crear alimento</h2><p>Valores por 100 g, de la etiqueta</p></div></div>
    <div class="set-grid">
      <label class="full">Nombre<input class="field" id="nf-name" placeholder="Ej. Pan integral"></label>
      <label class="full">Grupo<select class="field" id="nf-group">${Object.entries(GROUPS).map(([k, g]) => `<option value="${k}">${g.name}</option>`).join('')}</select></label>
      <label>kcal<input class="field" id="nf-kcal" type="text" inputmode="decimal"></label>
      <label>Proteína (g)<input class="field" id="nf-p" type="text" inputmode="decimal"></label>
      <label>Carbos (g)<input class="field" id="nf-c" type="text" inputmode="decimal"></label>
      <label>Grasas (g)<input class="field" id="nf-f" type="text" inputmode="decimal"></label>
      <label>Fibra (g)<input class="field" id="nf-fib" type="text" inputmode="decimal"></label>
      <label>Gramos por unidad<input class="field" id="nf-ug" type="text" inputmode="decimal" placeholder="Opcional"></label>
    </div>
    <div class="sh-actions"><button class="btn soft" data-act="backadd">Volver</button><button class="btn" data-act="savefood">Guardar</button></div>`);
}

// --- Tipo de día ---
function openDayType() {
  SH = { kind: 'daytype', type: getDay(UI.date).type };
  openSheet(''); renderDayType();
}
function renderDayType() {
  setSheet(`
    <div class="sh-head"><div><h2>¿Cuándo entrenas?</h2><p>${prettyDate(UI.date)} · mueve el orden y la hora de tus comidas</p></div></div>
    <div style="margin-top:10px">${Object.entries(DAY_TYPES).map(([k, t]) => `<button class="opt${SH.type === k ? ' on' : ''}" data-act="picktype" data-k="${k}">
      <i class="radio"></i><span><b>${esc(t.short)}</b><small>${esc(t.label)}</small></span></button>`).join('')}</div>
    ${repeatRow(`Repetir ${everyDay(UI.date)}`)}
    <div class="sh-actions one"><button class="btn" data-act="settype">Guardar</button></div>`);
}

// --- Ajustes ---
function openSettings() {
  const g = S.goals, p = S.profile;
  SH = { kind: 'settings' };
  openSheet(`
    <div class="sh-head"><div><h2>Ajustes</h2><p>Metas diarias y datos</p></div></div>
    <div class="set-grid">
      <label>Calorías (kcal)<input class="field" id="g-kcal" type="text" inputmode="numeric" value="${g.kcal}"></label>
      <label>Proteína (g)<input class="field" id="g-p" type="text" inputmode="numeric" value="${g.p}"></label>
      <label>Carbos (g)<input class="field" id="g-c" type="text" inputmode="numeric" value="${g.c}"></label>
      <label>Grasas (g)<input class="field" id="g-f" type="text" inputmode="numeric" value="${g.f}"></label>
      <label>Fibra (g)<input class="field" id="g-fib" type="text" inputmode="numeric" value="${g.fib}"></label>
      <label>Agua (L)<input class="field" id="g-w" type="text" inputmode="decimal" value="${g.water / 1000}"></label>
      <label>Peso inicial (kg)<input class="field" id="p-start" type="text" inputmode="decimal" value="${p.start}"></label>
      <label>Peso meta (kg)<input class="field" id="p-target" type="text" inputmode="decimal" value="${p.target}"></label>
    </div>
    <p class="hint" id="g-check"></p>
    <div class="sh-actions one"><button class="btn" data-act="savegoals">Guardar metas</button></div>
    <div class="sep"></div>
    <h3 class="sh-sec">Actualización</h3>
    <p class="sh-sub">Versión ${APP_VERSION}. Actualizar no borra tus datos.</p>
    <div class="sh-actions one"><button class="btn soft" data-act="update">Buscar actualización</button></div>
    <div class="sep"></div>
    <h3 class="sh-sec">Respaldo</h3>
    <p class="sh-sub">Tus datos se guardan solo en este dispositivo. Exporta un respaldo de vez en cuando.</p>
    <div class="sh-actions" style="grid-template-columns:1fr 1fr">
      <button class="btn soft" data-act="export">Exportar</button>
      <label class="btn soft" style="cursor:pointer">Importar<input id="imp" type="file" accept="application/json,.json" hidden></label>
    </div>
    <div class="sep"></div>
    <div class="actions" style="margin:12px 0 0">
      <button class="btn soft" data-act="resetplan">Restablecer plan original</button>
      <button class="btn danger" data-act="wipe">Borrar todos los datos</button>
    </div>
    <p class="foot">Valores aproximados con tablas USDA. Pesos de carnes, papa y granos ya cocidos; avena en seco.</p>`);
  updateGoalCheck();
}
function updateGoalCheck() {
  const el = $('#g-check'); if (!el) return;
  const p = num($('#g-p').value) || 0, c = num($('#g-c').value) || 0, f = num($('#g-f').value) || 0, k = num($('#g-kcal').value) || 0;
  const sum = p * 4 + c * 4 + f * 9;
  el.textContent = Math.abs(sum - k) > 150
    ? `Ojo: tus macros suman ${fmt(sum)} kcal y tu meta es ${fmt(k)}.`
    : `Tus macros suman ≈${fmt(sum)} kcal (la fibra y el redondeo explican diferencias pequeñas).`;
}

/* ================= Acciones ================= */
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.tm); toast.tm = setTimeout(() => t.classList.remove('show'), 1800);
}
function addEntry(listKey, valKey, inputId, dateId, min, max, label) {
  const v = num($(inputId).value), d = $(dateId).value || todayStr();
  if (v === null || v < min || v > max) { toast(`Escribe ${label} válido`); return; }
  S[listKey] = S[listKey].filter(x => x.d !== d);
  S[listKey].push({ d, [valKey]: Math.round(v * 10) / 10 });
  save(); render(); toast('Guardado');
}

const MAIN = {
  tab(b) {
    if (b.dataset.view === 'hoy' && UI.view === 'hoy') UI.date = todayStr(); // tocar Hoy otra vez = volver a hoy
    UI.view = b.dataset.view; render(); window.scrollTo(0, 0);
  },
  date(b) { UI.date = b.dataset.d; render(); },
  week(b) { UI.date = addDays(UI.date, +b.dataset.n); render(); },
  done(b) {
    const items = editDay(UI.date).meals[b.dataset.slot].items, on = !items.every(i => i.done);
    items.forEach(i => { i.done = on; }); save(); render();
  },
  check(b) {
    const it = editDay(UI.date).meals[b.dataset.slot].items[+b.dataset.i];
    it.done = !it.done; save(); render();
  },
  item(b) { openItem({ date: UI.date }, b.dataset.slot, +b.dataset.i); },
  add(b) { openAdd({ date: UI.date }, b.dataset.slot); },
  daytype() { openDayType(); },
  water(b) {
    const d = editDay(UI.date);
    d.water = Math.max(0, (d.water || 0) + +b.dataset.n); save(); render();
  },
  habit(b) {
    const d = editDay(UI.date); d.habits = d.habits || {};
    d.habits[b.dataset.k] = !d.habits[b.dataset.k]; save(); render();
  },
  resetday() {
    if (!confirm('¿Reiniciar este día? Se borran las marcas, el agua y los cambios de este día.')) return;
    delete S.log[UI.date]; save(); render();
  },
  settings() { openSettings(); },
  shop(b) { S.shop[b.dataset.id] = !S.shop[b.dataset.id]; if (!S.shop[b.dataset.id]) delete S.shop[b.dataset.id]; save(); render(); },
  shopreset() { if (confirm('¿Desmarcar toda la lista?')) { S.shop = {}; save(); render(); } },
  addw() { addEntry('weights', 'kg', '#w-kg', '#w-date', 30, 250, 'un peso'); },
  delw(b) { S.weights = S.weights.filter(x => x.d !== b.dataset.d); save(); render(); },
  addwaist() { addEntry('waist', 'cm', '#c-cm', '#c-date', 40, 200, 'una medida'); },
  delwaist(b) { S.waist = S.waist.filter(x => x.d !== b.dataset.d); save(); render(); },
};

const SHEET = {
  close() { closeSheet(); },
  qstep(b) {
    const x = food(SH.f), step = x.unitG || (SH.g >= 100 ? 10 : 5);
    SH.g = Math.max(0, Math.round(((SH.g || 0) + step * +b.dataset.n) * 10) / 10);
    $('#qty').value = SH.g; refreshItemParts();
  },
  qunit(b) { SH.g = food(SH.f).unitG * +b.dataset.n; $('#qty').value = SH.g; refreshItemParts(); },
  swap(b) { SH.f = b.dataset.f; SH.g = +b.dataset.g; renderItemSheet(); },
  saveitem() {
    if (!SH.g || SH.g <= 0) { toast('Escribe una cantidad'); return; }
    const items = mealsFor(SH.ctx, true)[SH.slot].items;
    // Lo que agregas hoy o en un día pasado ya te lo comiste
    if (SH.mode === 'add') items.push({ f: SH.f, g: SH.g, done: SH.ctx.date <= todayStr() });
    else items[SH.i] = { f: SH.f, g: SH.g, done: !!items[SH.i].done };
    if (SH.rep) repeatMeal(SH.ctx, SH.slot);
    save(); closeSheet(); render();
  },
  remove() {
    mealsFor(SH.ctx, true)[SH.slot].items.splice(SH.i, 1);
    if (SH.rep) repeatMeal(SH.ctx, SH.slot);
    save(); closeSheet(); render(); toast('Alimento quitado');
  },
  pick(b) {
    const x = food(b.dataset.f);
    SH = { kind: 'item', mode: 'add', ctx: SH.ctx, slot: SH.slot, f: x.id, g: x.unitG || 100, back: SH.q };
    renderItemSheet();
  },
  backlist() { SH = { kind: 'add', ctx: SH.ctx, slot: SH.slot, q: SH.back || '' }; renderAddSheet(); },
  newfood() { SH.kind = 'newfood'; renderNewFood(); },
  backadd() { SH.kind = 'add'; renderAddSheet(); },
  savefood() {
    const name = $('#nf-name').value.trim();
    const vals = ['kcal', 'p', 'c', 'f', 'fib'].map(k => num($('#nf-' + k).value) || 0);
    if (!name) { toast('Ponle un nombre'); return; }
    if (!vals[0]) { toast('Escribe las kcal por 100 g'); return; }
    const id = 'c' + Date.now().toString(36), ug = num($('#nf-ug').value);
    S.custom[id] = { id, name, group: $('#nf-group').value, kcal: vals[0], p: vals[1], c: vals[2], f: vals[3], fib: vals[4], unit: ug ? 'unidad' : null, unitG: ug || null };
    save();
    SH = { kind: 'item', mode: 'add', ctx: SH.ctx, slot: SH.slot, f: id, g: ug || 100, back: '' };
    renderItemSheet();
  },
  rep(b) { SH.rep = !SH.rep; b.classList.toggle('on', SH.rep); b.setAttribute('aria-checked', SH.rep); },
  picktype(b) { SH.type = b.dataset.k; renderDayType(); },
  settype() {
    editDay(UI.date).type = SH.type;
    if (SH.rep) S.plan[wdOf(UI.date)].type = SH.type;
    save(); closeSheet(); render();
  },
  savegoals() {
    const v = id => num($(id).value);
    const g = { kcal: v('#g-kcal'), p: v('#g-p'), c: v('#g-c'), f: v('#g-f'), fib: v('#g-fib') };
    if (Object.values(g).some(x => x === null || x < 0)) { toast('Revisa las metas'); return; }
    Object.assign(S.goals, g);
    const w = v('#g-w'); if (w) S.goals.water = Math.round(w * 1000);
    const st = v('#p-start'), tg = v('#p-target');
    if (st) S.profile.start = st; if (tg) S.profile.target = tg;
    save(); closeSheet(); render(); toast('Metas guardadas');
  },
  export() {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `mis-macros-${todayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  update(b) { updateNow(b); },
  resetplan() {
    if (!confirm('¿Restablecer el plan semanal original? Tus registros de Hoy, peso y cintura se mantienen.')) return;
    S.plan = buildDefaultPlan(); save(); closeSheet(); render(); toast('Plan restablecido');
  },
  wipe() {
    if (!confirm('¿Borrar todos los datos? Esto no se puede deshacer.')) return;
    S = fresh(); save(); closeSheet(); render(); toast('Datos borrados');
  },
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const inSheet = !!b.closest('#sheet');
  const fn = (inSheet ? SHEET : MAIN)[b.dataset.act];
  if (fn) fn(b, e);
});

document.addEventListener('input', e => {
  if (!SH) return;
  if (e.target.id === 'qty') { SH.g = num(e.target.value) || 0; refreshItemParts(); }
  else if (e.target.id === 'q') { SH.q = e.target.value; $('#al').innerHTML = addListHTML(SH.q); }
  else if (/^g-(kcal|p|c|f)$/.test(e.target.id)) updateGoalCheck();
});

document.addEventListener('change', e => {
  if (e.target.id !== 'imp' || !e.target.files[0]) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      if (!data || !Array.isArray(data.plan) || data.plan.length !== 7 || !data.goals) throw new Error('formato');
      if (!confirm('¿Reemplazar tus datos actuales por este respaldo?')) return;
      const f = fresh();
      S = upgrade({ ...f, v: 1, ...data, goals: { ...f.goals, ...data.goals }, profile: { ...f.profile, ...data.profile } });
      save(); closeSheet(); render(); toast('Respaldo importado');
    } catch (err) { toast('El archivo no es un respaldo válido'); }
  };
  r.readAsText(e.target.files[0]);
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && SH) closeSheet();
  if (e.key === 'Enter' && e.target.id === 'qty') SHEET.saveitem();
});

// Si la app queda abierta pasada la medianoche, saltar al nuevo día.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const t = todayStr();
  if (t !== UI.lastToday) {
    if (UI.date === UI.lastToday) UI.date = t;
    UI.lastToday = t;
    render();
  }
});

render();

/* ================= Actualizaciones ================= */
const canSW = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost');
let updatePending = false;

// No recargar mientras escribes o tienes una hoja abierta: se hace al terminar.
function applyUpdate() {
  if (SH || (document.activeElement && document.activeElement.matches('input, select'))) { updatePending = true; return; }
  location.reload();
}

async function updateNow(btn) {
  btn.disabled = true; btn.textContent = 'Buscando…';
  const back = msg => { btn.disabled = false; btn.textContent = 'Buscar actualización'; toast(msg); };
  let latest;
  try {
    const res = await fetch('sw.js', { cache: 'no-store' });
    latest = res.ok && +(/VERSION = (\d+)/.exec(await res.text()) || [])[1];
    if (!latest) throw new Error('version');
  } catch (e) { back('No se pudo comprobar. Revisa tu internet'); return; }
  if (latest <= APP_VERSION) { back('Ya tienes la última versión'); return; }
  btn.textContent = 'Actualizando…';
  SH = null; // deja que la recarga ocurra en cuanto la versión nueva esté lista
  btn.blur();
  // Respaldo: si en 12 s no se activó sola, quitar la copia guardada y abrir la de internet. Tus datos no se tocan.
  setTimeout(async () => {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) await reg.unregister();
      for (const k of await caches.keys()) if (k.startsWith('mis-macros-')) await caches.delete(k);
    } catch (e) { /* sin copia guardada */ }
    location.reload();
  }, 12000);
  if (canSW) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
}

if (canSW) {
  const hadSW = !!navigator.serviceWorker.controller;
  let first = !hadSW;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (first) { first = false; return; } // primera visita: ya es la versión nueva
    applyUpdate();
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
  // El iPhone deja la app dormida en vez de cerrarla: al volver, buscar versión nueva.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (updatePending) { applyUpdate(); return; }
    navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
  });
}
