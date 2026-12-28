'use strict';

/* ================= Utilidades ================= */
const KEY = 'misMacros.v1';
const APP_VERSION = 5; // igual que VERSION en sw.js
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
    v: 2,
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
// v2 (27-12-2026): 1 scoop diario de whey en la última comida; salen las 3 claras y 100 g de yogur.
// Respeta lo que el usuario haya cambiado, los días pasados y las comidas ya marcadas.
function upgrade(s) {
  if (s.v >= 2) return s;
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
  s.v = 2;
  return s;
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

const UI = { view: 'hoy', date: todayStr(), wd: wdOf(todayStr()), lastToday: todayStr() };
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
  for (const k of Object.keys(p.meals)) meals[k] = { ...clone(p.meals[k]), done: false };
  meals.X = { items: [], note: '', done: true };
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
  for (const m of Object.values(day.meals)) if (!onlyDone || m.done) items = items.concat(m.items);
  return macrosOf(items);
}
function waterGoal(type) { return S.goals.water + (DAY_TYPES[type].gym ? S.goals.waterGym : 0); }
function ctxOfView() { return UI.view === 'plan' ? { s: 'plan', wd: UI.wd } : { s: 'day', date: UI.date }; }
function mealsFor(ctx, write) {
  if (ctx.s === 'plan') return S.plan[ctx.wd].meals;
  return (write ? editDay(ctx.date) : getDay(ctx.date)).meals;
}
function slotName(ctx, k) {
  if (k === 'X') return 'Extras';
  const type = ctx.s === 'plan' ? S.plan[ctx.wd].type : getDay(ctx.date).type;
  const s = slotsOf(type).find(x => x.k === k);
  return s ? s.name : '';
}

/* ================= Componentes ================= */
function ring(value, goal, size, sw, color) {
  const r = (size - sw) / 2, c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, goal ? value / goal : 0));
  const col = goal && value > goal * 1.05 ? 'var(--p)' : color;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--fill)" stroke-width="${sw}"/>
    ${pct > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}
  </svg>`;
}
function macroBar(label, v, goal, color) {
  const pct = Math.min(100, goal ? (v / goal) * 100 : 0);
  return `<div class="mb"><div class="mb-top"><span>${label}</span><b>${fmt(v)}<small> / ${fmt(goal)} g</small></b></div>
    <div class="bar"><i style="width:${pct}%;background:${color}"></i></div></div>`;
}
function header(title, eyebrow) {
  return `<header class="top"><div><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1></div>
    <button class="icon-btn" data-act="settings" aria-label="Ajustes">${ICON.gear}</button></header>`;
}
function mealCard(slot, meal, checkable) {
  const t = macrosOf(meal.items);
  const items = meal.items.map((it, i) => {
    const x = food(it.f);
    return `<button class="item" data-act="item" data-slot="${slot.k}" data-i="${i}">
      <span class="it-name">${esc(x.name)}<small>${portionLabel(it)}</small></span>
      <span class="it-kcal">${fmt(x.kcal * it.g / 100)}</span></button>`;
  }).join('');
  return `<section class="card meal${checkable && meal.done ? ' done' : ''}">
    <header class="meal-h">
      ${checkable ? `<button class="chk${meal.done ? ' on' : ''}" data-act="done" data-slot="${slot.k}" aria-label="Marcar ${esc(slot.name)} como comido">${ICON.check}</button>` : ''}
      <div class="meal-t"><h3>${esc(slot.name)}</h3><span>${esc(slot.time)}</span></div>
      <div class="meal-k"><b>${fmt(t.kcal)}</b><span>kcal</span></div>
    </header>
    <div class="meal-m"><span class="m-p">P ${fmt(t.p)} g</span><span class="m-c">C ${fmt(t.c)} g</span><span class="m-f">G ${fmt(t.f)} g</span></div>
    <div class="items">${items || '<p class="empty">Sin alimentos</p>'}</div>
    ${meal.note ? `<p class="note">${esc(meal.note)}</p>` : ''}
    <button class="add" data-act="add" data-slot="${slot.k}">${ICON.plus}Agregar alimento</button>
  </section>`;
}

/* ================= Vistas ================= */
const VIEWS = {};

VIEWS.hoy = () => {
  const day = getDay(UI.date), type = DAY_TYPES[day.type], t = todayStr();
  const title = UI.date === t ? 'Hoy' : UI.date === addDays(t, -1) ? 'Ayer' : UI.date === addDays(t, 1) ? 'Mañana' : DAY_NAMES[wdOf(UI.date)];
  let h = header(title, prettyDate(UI.date));

  // Semana
  const mon = mondayOf(UI.date);
  h += `<div class="week"><button class="wk-nav" data-act="week" data-n="-7" aria-label="Semana anterior">${ICON.chevL}</button><div class="wk-days">`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), dd = getDay(d), e = dayTotals(dd, true).kcal;
    h += `<button class="wk-day${d === UI.date ? ' sel' : ''}${d === t ? ' today' : ''}" data-act="date" data-d="${d}" aria-label="${prettyDate(d)}">
      <span class="wk-l">${DAY_SHORT[i]}</span>
      <span class="wk-n">${ring(e, S.goals.kcal, 38, 3, 'var(--accent)')}<em>${parseYmd(d).getDate()}</em></span>
      <i class="wk-dot${DAY_TYPES[dd.type].gym ? ' on' : ''}"></i></button>`;
  }
  h += `</div><button class="wk-nav" data-act="week" data-n="7" aria-label="Semana siguiente">${ICON.chevR}</button></div>`;

  // Resumen
  const eaten = dayTotals(day, true), planned = dayTotals(day, false), g = S.goals, left = g.kcal - eaten.kcal;
  h += `<section class="card summary">
    <div class="sum-top">
      <div class="sum-ring">${ring(eaten.kcal, g.kcal, 140, 12, 'var(--accent)')}
        <div class="sum-center"><b>${fmt(Math.abs(left))}</b><span>${left >= 0 ? 'kcal restantes' : 'kcal de más'}</span></div></div>
      <div class="sum-side">
        <div><span>Meta</span><b>${fmt(g.kcal)}</b></div>
        <div><span>Comido</span><b>${fmt(eaten.kcal)}</b></div>
        <div><span>Plan del día</span><b>${fmt(planned.kcal)}</b></div>
      </div>
    </div>
    <div class="macros">${macroBar('Proteína', eaten.p, g.p, 'var(--p)')}${macroBar('Carbos', eaten.c, g.c, 'var(--c)')}${macroBar('Grasas', eaten.f, g.f, 'var(--f)')}</div>
    <div class="fiber"><span>Fibra</span><span>${fmt(eaten.fib)} / ${fmt(g.fib)} g</span></div>
  </section>`;

  h += `<button class="daytype" data-act="daytype"><span class="dt-ic">${type.gym ? ICON.gym : ICON.rest}</span>
    <span><b>${esc(type.short)}</b>${esc(type.label)}</span>${ICON.chevR}</button>`;

  for (const slot of slotsOf(day.type)) h += mealCard(slot, day.meals[slot.k], true);
  const X = day.meals.X || { items: [] };
  if (X.items.length) h += mealCard({ k: 'X', name: 'Extras', time: 'Fuera del plan' }, X, true);
  else h += `<button class="card add-extra" data-act="add" data-slot="X">${ICON.plus}Agregar algo fuera del plan</button>`;

  // Agua
  const wg = waterGoal(day.type), cups = Math.round((day.water || 0) / 250), n = Math.max(Math.ceil(wg / 250), cups);
  let cupsH = '';
  for (let i = 0; i < n; i++) cupsH += `<button class="cup${i < cups ? ' on' : ''}" data-act="cup" data-i="${i}" aria-label="Vaso ${i + 1}">${ICON.drop}</button>`;
  h += `<section class="card"><div class="row-h"><h3>Agua</h3><span><b>${fmt1((day.water || 0) / 1000)}</b> / ${fmt1(wg / 1000)} L</span></div>
    <div class="cups">${cupsH}</div>
    <p class="note">Cada gota = 250 ml.${type.gym ? ' Incluye +0.75 L por el entreno.' : ''} Orina clara = vas bien.</p></section>`;

  // Hábitos
  h += `<section class="card"><div class="row-h"><h3>Hábitos</h3></div><div class="chips">
    ${HABITS.map(([k, l]) => `<button class="chip${day.habits && day.habits[k] ? ' on' : ''}" data-act="habit" data-k="${k}">${ICON.check}${esc(l)}</button>`).join('')}
  </div></section>`;

  if (S.log[UI.date]) h += `<button class="link center-link" data-act="resetday">Volver a cargar este día desde el plan</button>`;
  return h;
};

VIEWS.plan = () => {
  const wd = UI.wd, p = S.plan[wd], type = DAY_TYPES[p.type];
  const tots = S.plan.map(d => dayTotals(d, false));
  const avgK = tots.reduce((a, t) => a + t.kcal, 0) / 7, avgP = tots.reduce((a, t) => a + t.p, 0) / 7;
  const gyms = S.plan.filter(d => DAY_TYPES[d.type].gym).length;
  let h = header('Plan semanal', `Recomposición · ${fmt(S.goals.kcal)} kcal`);
  h += `<section class="card">
    <div class="ov-stats"><div><b>${fmt(avgK)}</b><span>kcal por día</span></div><div><b>${fmt(avgP)} g</b><span>proteína por día</span></div><div><b>${gyms}</b><span>días de gym</span></div></div>
    <div class="ov-days">${S.plan.map((d, i) => `<button class="ov-day${i === wd ? ' sel' : ''}" data-act="wd" data-i="${i}">
      <span>${DAY_SHORT[i]}</span><b>${fmt(tots[i].kcal)}</b><i class="${DAY_TYPES[d.type].gym ? 'gym' : ''}">${DAY_TYPES[d.type].gym ? 'Gym' : 'Libre'}</i></button>`).join('')}</div>
  </section>`;

  h += `<h2 class="sec">${DAY_NAMES[wd]}</h2>
    <div class="seg">${Object.entries(DAY_TYPES).map(([k, t]) => `<button class="${p.type === k ? 'on' : ''}" data-act="ptype" data-k="${k}">${t.seg}</button>`).join('')}</div>
    <p class="seg-label">${esc(type.label)} · el tipo de día cambia el orden y la hora, no los alimentos.</p>`;

  const t = tots[wd], g = S.goals;
  const cell = (v, goal, label, unit) => `<div><b>${fmt(v)}${unit}</b><span>${label}</span><small>${Math.round(v - goal) === 0 ? 'igual a la meta' : signed(Math.round(v - goal), 0) + ' vs meta'}</small></div>`;
  h += `<section class="card"><div class="tot-grid">${cell(t.kcal, g.kcal, 'kcal', '')}${cell(t.p, g.p, 'proteína', ' g')}${cell(t.c, g.c, 'carbos', ' g')}${cell(t.f, g.f, 'grasas', ' g')}</div></section>`;

  for (const slot of slotsOf(p.type)) h += mealCard(slot, p.meals[slot.k], false);

  h += `<div class="actions">
    <button class="btn ghost" data-act="copyday">Copiar ${DAY_NAMES[wd].toLowerCase()} a otros días</button>
  </div>
  <p class="foot">Los cambios del plan se aplican a los días que aún no has tocado en Hoy.</p>`;
  return h;
};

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
  let h = header('Compras', `Semana del ${shortDate(mondayOf(todayStr()))}`);
  h += `<section class="card shop-sum"><div class="row-h"><h3>${done} de ${total} listos</h3>
      <button class="link" data-act="shopreset">Desmarcar todo</button></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <p class="note">Alcanza para 7 días del menú: lentejas en 4 almuerzos (2 tandas) y papa en los otros 3, tilapia 5 días y pescado azul 2. Cantidades en crudo, como se compran.</p>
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

  let h = header('Progreso', `Meta ${fmt1(pr.target)} kg`);
  h += `<section class="card">
    <div class="stat-big"><div><b>${fmt1(current)}<small>kg</small></b><p class="lbl">${w0 ? `Promedio de ${w0.n} pesada${w0.n > 1 ? 's' : ''} (7 días)` : ws.length ? 'Última pesada' : 'Peso inicial'}</p></div>
      ${change !== null ? `<span class="delta${change < 0 ? ' good' : ''}">${signed(change)} kg vs semana pasada</span>` : ''}</div>
    <div class="goal-row"><span>Inicio ${fmt1(pr.start)} kg</span><span>${left > 0 ? `Faltan ${fmt1(left)} kg` : '¡Meta alcanzada!'}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
  </section>`;

  h += `<section class="card"><div class="row-h"><h3>Peso</h3><span>en ayunas</span></div>
    ${weightChart(ws)}
    <div class="form-row">
      <input class="field" id="w-kg" type="text" inputmode="decimal" autocomplete="off" placeholder="kg" aria-label="Peso en kg">
      <input class="field date" id="w-date" type="date" value="${t}" max="${t}" aria-label="Fecha">
      <button class="btn" data-act="addw">Guardar</button>
    </div>
    <p class="note">Pésate 3–4 mañanas por semana en ayunas y guíate por el promedio, no por un día suelto.</p>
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
    <p class="note">Mídela a la altura del ombligo, relajado, cada 2 semanas.</p>
    ${wa.length ? `<div class="hist">${wa.slice(-4).reverse().map(w => `<div class="hist-row"><span>${prettyDate(w.d)}</span><b>${fmt1(w.cm)} cm</b>
      <button data-act="delwaist" data-d="${w.d}" aria-label="Borrar">${ICON.x}</button></div>`).join('')}</div>` : ''}
  </section>`;

  h += `<section class="card"><div class="row-h"><h3>Cómo ajustar cada 2 semanas</h3></div>
    <p class="status">${esc(st.msg)}</p>
    <div class="rules">${ADJUST_RULES.map(r => `<div class="rule${st.id === r.id ? ' hit' : ''}"><p>${esc(r.when)}</p><b>${esc(r.todo)}</b></div>`).join('')}</div>
  </section>`;
  return h;
};

VIEWS.guia = () => {
  const row = (id, g) => { const x = food(id), m = macrosOf([{ f: id, g }]); return { x, g, m }; };
  const prot = [['pollo', 130], ['tilapia', 150], ['atun', 160]].map(a => row(...a));
  const carb = [['papa', 250], ['camote', 240], ['arroz', 170], ['fideos', 140], ['quinua', 180], ['lentejas', 190]].map(a => row(...a));
  let h = header('Guía', 'Tu plan, en corto');
  h += `<section class="card guide"><h3>Intercambios</h3>
    <p>Cambia un alimento por otro de su misma tabla y el día casi no se mueve. Pesos en cocido. En cualquier comida, toca un alimento y elige «Intercambiar por».</p>
    <h4>Proteínas (≈40 g de proteína)</h4>
    <table class="tbl"><tr><th>Alimento</th><th>Cantidad</th><th>kcal</th><th>Prot.</th></tr>
      ${prot.map(r => `<tr><td>${esc(r.x.name.replace(/ \(.*\)/, ''))}</td><td>${r.g} g</td><td>${fmt(r.m.kcal)}</td><td>${fmt(r.m.p)} g</td></tr>`).join('')}</table>
    <p class="note">Jurel, bonito o caballa dan una proteína parecida pero más grasa: el día que los uses, quita el aceite de oliva de esa comida.</p>
    <h4>Carbohidratos (≈220 kcal)</h4>
    <table class="tbl"><tr><th>Alimento</th><th>Cantidad</th><th>Carbos</th><th>Prot.</th></tr>
      ${carb.map(r => `<tr><td>${esc(r.x.name.replace(/ \(.*\)/, ''))}</td><td>${r.g} g</td><td>${fmt(r.m.c)} g</td><td>${fmt(r.m.p)} g</td></tr>`).join('')}</table>
  </section>`;

  h += `<section class="card guide"><h3>Si cambia el turno o tienes clase</h3>
    <p>Las comidas no cambian, solo se mueven alrededor del entreno: comida completa 2.5–3 h antes, snack 45–60 min antes y proteína dentro de las 2 h después.</p>
    <ul>
      <li><b>Gym noche:</b> entreno 9:30 p.m., el menú base.</li>
      <li><b>Gym tarde + clase:</b> días libres con gym 4–5:30 p.m. y clase 7–11 p.m. El almuerzo hace de comida pre-entreno.</li>
      <li><b>Gym mañana:</b> snack 45–60 min antes y el desayuno completo al salir del gym.</li>
    </ul>
    <p class="note">Elige el tipo de día en Hoy (solo ese día) o en Plan (toda la semana).</p>
  </section>`;

  h += `<section class="card guide"><h3>Alimentos que te ayudan</h3>
    <h4>Contra el hambre</h4>
    <ul>
      <li>Papa sancochada: de los alimentos más saciantes por caloría.</li>
      <li>Huevos, claras y yogur griego: proteína que llena y cuesta pocas kcal.</li>
      <li>Lentejas y menestras: proteína + fibra.</li>
      <li>Avena cocida (no cruda): ocupa más volumen en el estómago.</li>
      <li>Fruta entera en vez de jugo: fresas, papaya, manzana.</li>
      <li>Comodines casi sin calorías: pepino, zanahoria cruda, caldo de verduras, gelatina sin azúcar, infusiones, canchita casera sin mantequilla.</li>
    </ul>
    <h4>Para entrenar con fuerza</h4>
    <ul>
      <li>Comida pre-entreno: papa, camote, arroz o fideos con proteína magra y poca grasa.</li>
      <li>45–60 min antes: carbos rápidos sin fibra, como plátano, galletas de arroz o pan francés con mermelada o miel.</li>
    </ul>
    <h4>Para rendir en el trabajo y la universidad</h4>
    <ul>
      <li>Desayuno con proteína + avena: energía pareja toda la mañana.</li>
      <li>Pescado azul 2 veces por semana: omega-3 para el cerebro.</li>
      <li>No te saltes comidas: el hambre fuerte baja la concentración y empuja a picar.</li>
    </ul>
  </section>`;

  h += `<section class="card guide"><h3>Hidratación, café y suplementos</h3>
    <ul>
      <li><b>Agua:</b> ~3 L al día, más 0.5–0.75 L por hora de entreno.</li>
      <li><b>Sal:</b> no la elimines; con el sudor del gym necesitas sodio. Usa sal yodada al cocinar.</li>
      <li><b>Café:</b> solo hasta las 2 p.m.; su efecto dura 5–6 h y de noche te quita sueño.</li>
      <li><b>Creatina monohidrato:</b> 3–5 g diarios, también los días sin gym. Si tienes algún problema renal, consulta antes a un médico.</li>
      <li><b>Proteína whey:</b> 1 scoop (30 g) al día en la última comida, cerca de las 11 p.m., también los días sin gym. Si entrenas de noche, al salir del gym. Si un día no la tomas, come 250 g de yogur y agrega 3 claras al desayuno.</li>
      <li><b>Sueño:</b> 7 h o más; con menos, el hambre y la fatiga suben.</li>
    </ul>
  </section>`;

  h += `<section class="card guide"><h3>Lo que le falta al menú</h3>
    <p>Casi todo está cubierto; faltan vitamina D y omega-3 de pescado, y el calcio queda algo bajo.</p>
    <ul>
      <li><b>Omega-3 y vitamina D:</b> pescado azul (jurel, bonito, caballa o sardina) 2 veces por semana; ya está en tu plan.</li>
      <li><b>Vitamina D:</b> 10–15 min de sol en cara y brazos al día. Si quieres suplementar, que un médico mida primero tu nivel.</li>
      <li><b>Calcio:</b> prepara el scoop con un vaso de leche descremada en vez de agua (+68 kcal) y queda completo.</li>
      <li><b>Fibra alta (45 g):</b> toma bastante agua. Si te hincha, cambia las lentejas por quinua.</li>
    </ul>
  </section>
  <p class="foot">Valores aproximados con tablas de composición USDA; las marcas peruanas varían un poco.</p>`;
  return h;
};

function render() {
  $('#view').innerHTML = VIEWS[UI.view]();
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.view === UI.view));
}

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
  const what = { p: 'misma proteína', c: 'mismos carbos', f: 'misma grasa', kcal: 'mismas kcal' }[key];
  const opts = swapOptions(SH.f, SH.g || 0);
  if (!opts.length) return '';
  return `<h3 class="sh-sec">Intercambiar por</h3><p class="sh-sub">Cantidad para la ${what}</p>
    ${opts.map(o => `<button class="swap" data-act="swap" data-f="${o.y.id}" data-g="${o.g}">
      <span>${esc(o.y.name)}<small>${portionLabel({ f: o.y.id, g: o.g })}</small></span>
      <em>${fmt(o.m.kcal)} kcal<br>${signed(Math.round(o.m.kcal - cur), 0)}</em></button>`).join('')}`;
}
function renderItemSheet() {
  const x = food(SH.f), adding = SH.mode === 'add';
  const units = x.unit && x.unitG
    ? `<div class="chips">${[1, 2, 3, 4].map(n => `<button class="chip" data-act="qunit" data-n="${n}">${n} ${plural(x.unit, n)}</button>`).join('')}</div>` : '';
  setSheet(`
    <div class="sh-head"><div><h2>${esc(x.name)}</h2><p>${esc(slotName(SH.ctx, SH.slot))}</p></div><span class="tag">${GROUPS[x.group].name}</span></div>
    <div class="qty"><button data-act="qstep" data-n="-1" aria-label="Menos">−</button>
      <label><input id="qty" type="text" inputmode="decimal" value="${SH.g}" aria-label="Cantidad"><span>${unitOf(SH.f)}</span></label>
      <button data-act="qstep" data-n="1" aria-label="Más">+</button></div>
    ${units}
    <div class="sh-macros" id="shm">${itemMacrosHTML()}</div>
    <div id="shs">${adding ? '' : swapsHTML()}</div>
    <div class="sh-actions">
      ${adding ? '<button class="btn soft" data-act="backlist">Volver</button>' : '<button class="btn soft" data-act="remove" style="color:var(--danger)">Quitar</button>'}
      <button class="btn" data-act="saveitem">${adding ? 'Agregar' : 'Guardar'}</button>
    </div>`);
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
      <span>${esc(f.name)}<small>${fmt(f.kcal)} kcal · P ${fmt1(f.p)} · C ${fmt1(f.c)} · G ${fmt1(f.f)} por 100 ${unitOf(f.id)}</small></span>${ICON.plus}</button>`).join('');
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

// --- Tipo de día (solo ese día) ---
function openDayType() {
  const day = getDay(UI.date);
  SH = { kind: 'daytype' };
  openSheet(`
    <div class="sh-head"><div><h2>Tipo de día</h2><p>${prettyDate(UI.date)} · cambia el orden y la hora de las comidas</p></div></div>
    <div style="margin-top:10px">${Object.entries(DAY_TYPES).map(([k, t]) => `<button class="opt${day.type === k ? ' on' : ''}" data-act="settype" data-k="${k}">
      <i class="radio"></i><span><b>${esc(t.short)}</b><small>${esc(t.label)}</small></span></button>`).join('')}</div>
    <p class="hint">Para cambiarlo todas las semanas, hazlo en Plan.</p>`);
}

// --- Copiar día del plan ---
function openCopy() {
  SH = { kind: 'copy', sel: {} };
  openSheet(''); renderCopy();
}
function renderCopy() {
  const html = `
    <div class="sh-head"><div><h2>Copiar ${DAY_NAMES[UI.wd].toLowerCase()}</h2><p>Reemplaza las comidas y el tipo de día de:</p></div></div>
    <div style="margin-top:8px">${DAY_NAMES.map((n, i) => i === UI.wd ? '' : `<button class="li${SH.sel[i] ? ' on' : ''}" data-act="copysel" data-i="${i}">
      <span class="box">${ICON.check}</span><span class="li-t"><b style="text-decoration:none;color:var(--ink)">${n}</b></span></button>`).join('')}</div>
    <div class="sh-actions"><button class="btn soft" data-act="close">Cancelar</button><button class="btn" data-act="copygo">Copiar</button></div>`;
  setSheet(html);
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
    <p class="foot">Valores aproximados con tablas USDA.</p>`);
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
  tab(b) { UI.view = b.dataset.view; render(); window.scrollTo(0, 0); },
  date(b) { UI.date = b.dataset.d; render(); },
  week(b) { UI.date = addDays(UI.date, +b.dataset.n); render(); },
  done(b) {
    const m = editDay(UI.date).meals[b.dataset.slot];
    m.done = !m.done; save(); render();
  },
  item(b) { openItem(ctxOfView(), b.dataset.slot, +b.dataset.i); },
  add(b) { openAdd(ctxOfView(), b.dataset.slot); },
  daytype() { openDayType(); },
  cup(b) {
    const d = editDay(UI.date), i = +b.dataset.i, cups = Math.round((d.water || 0) / 250);
    d.water = (i + 1 === cups ? i : i + 1) * 250; save(); render();
  },
  habit(b) {
    const d = editDay(UI.date); d.habits = d.habits || {};
    d.habits[b.dataset.k] = !d.habits[b.dataset.k]; save(); render();
  },
  resetday() {
    if (!confirm('¿Volver a cargar este día desde el plan? Se borran las marcas, el agua y los cambios de este día.')) return;
    delete S.log[UI.date]; save(); render();
  },
  settings() { openSettings(); },
  wd(b) { UI.wd = +b.dataset.i; render(); },
  ptype(b) { S.plan[UI.wd].type = b.dataset.k; save(); render(); },
  copyday() { openCopy(); },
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
    if (SH.mode === 'add') items.push({ f: SH.f, g: SH.g });
    else items[SH.i] = { f: SH.f, g: SH.g };
    save(); closeSheet(); render();
  },
  remove() {
    mealsFor(SH.ctx, true)[SH.slot].items.splice(SH.i, 1);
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
  settype(b) { editDay(UI.date).type = b.dataset.k; save(); closeSheet(); render(); },
  copysel(b) { const i = +b.dataset.i; SH.sel[i] = !SH.sel[i]; renderCopy(); },
  copygo() {
    const targets = Object.keys(SH.sel).filter(k => SH.sel[k]).map(Number);
    if (!targets.length) { toast('Elige al menos un día'); return; }
    targets.forEach(i => { S.plan[i] = clone(S.plan[UI.wd]); });
    save(); closeSheet(); render(); toast(`Copiado a ${targets.length} día${targets.length > 1 ? 's' : ''}`);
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
