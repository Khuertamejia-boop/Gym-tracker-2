// Prueba de navegador (Playwright). Se ejecuta con tests/run.sh.
// Web de macros (macros/): resumen del día, marcar comidas, intercambiar y agregar alimentos,
// plan semanal por tipo de día, compras, progreso y guía. Siempre en modo claro, aunque el iPhone esté en oscuro.
const { chromium, devices } = require('playwright');
const OUT = process.env.OUT;
const URL = 'http://localhost:8766/macros/';
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], colorScheme: scheme });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    p.on('dialog', (d) => d.accept());
    await p.goto(URL); await p.waitForTimeout(500);

    // Solo modo claro, también con el teléfono en oscuro
    const fondo = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    console.log(scheme, 'fondo:', fondo);
    if (fondo !== 'rgb(242, 242, 238)') errs.push('la web no se ve en modo claro con el teléfono en ' + scheme);

    // Plan por defecto: 7 días cerca de 2,015 kcal y 4 días de gym
    const plan = await p.evaluate(() => S.plan.map((d) => ({ type: d.type, kcal: Math.round(dayTotals(d).kcal), p: Math.round(dayTotals(d).p) })));
    console.log(scheme, 'plan:', plan.map((d) => `${d.type} ${d.kcal}/${d.p}`).join(' · '));
    if (plan.some((d) => Math.abs(d.kcal - 2015) > 15)) errs.push('algún día del plan se aleja de 2,015 kcal');
    if (plan.filter((d) => ['noche', 'tarde', 'manana'].includes(d.type)).length !== 4) errs.push('el plan no tiene 4 días de gym');

    if (!(await p.evaluate(() => S.plan.every((d) => d.meals.E.items.filter((i) => i.f === 'whey' && i.g === 30).length === 1)))) errs.push('falta el scoop diario');

    // Datos de la versión anterior: se agrega el scoop sin tocar lo pasado, lo ya comido ni lo cambiado
    const mig = await p.evaluate(() => {
      const dia = () => ({ type: 'noche', meals: { A: { items: [{ f: 'huevo', g: 100 }, { f: 'clara', g: 99 }], done: false }, E: { items: [{ f: 'yogur', g: 250 }], note: 'Yogur con ≥9 g…', done: false } } });
      const s = { v: 1, goals: { kcal: 2015, p: 174, c: 200 }, plan: Array.from({ length: 7 }, dia), log: { [addDays(todayStr(), -1)]: dia(), [todayStr()]: dia() } };
      s.log[todayStr()].meals.A.done = true;
      s.plan[1].meals.E.items[0].g = 180;
      upgrade(s); upgrade(s);
      const r = (d) => ['A', 'E'].map((k) => d.meals[k].items.map((i) => i.f + i.g).join('+')).join(' | ');
      return [r(s.plan[0]), r(s.plan[1]), r(s.log[addDays(todayStr(), -1)]), r(s.log[todayStr()]), s.goals.p, s.goals.c].join(' ; ');
    });
    console.log(scheme, 'migración:', mig);
    if (mig !== 'huevo100 | whey30+yogur150 ; huevo100 | whey30+yogur180 ; huevo100+clara99 | yogur250 ; huevo100+clara99 | whey30+yogur150 ; 178 ; 200') errs.push('migración incorrecta');

    // Hoy: nada comido al empezar; al marcar el desayuno suma 481 kcal
    const comido = async () => (await p.textContent('.sum-side div:nth-child(2) b')).trim();
    if ((await comido()) !== '0') errs.push('el día no empieza en 0 kcal comidas');
    await p.click('[data-act="done"][data-slot="A"]');
    console.log(scheme, 'comido tras desayuno:', await comido());
    if ((await comido()) !== '481') errs.push('el desayuno no suma 481 kcal');
    await p.screenshot({ path: `${OUT}/macros-${scheme}-1-hoy.png` });
    await p.screenshot({ path: `${OUT}/macros-${scheme}-1-hoy-completo.png`, fullPage: true });

    // Intercambiar el primer alimento de la comida C por pollo (misma proteína)
    await p.click('[data-act="item"][data-slot="C"][data-i="0"]'); await p.waitForTimeout(350);
    await p.screenshot({ path: `${OUT}/macros-${scheme}-2-alimento.png` });
    await p.click('#sheet [data-act="swap"][data-f="pollo"]');
    await p.click('#sheet [data-act="saveitem"]'); await p.waitForTimeout(300);
    const c0 = await p.evaluate(() => S.log[UI.date].meals.C.items[0]);
    console.log(scheme, 'intercambio:', JSON.stringify(c0));
    if (c0.f !== 'pollo' || c0.g < 110 || c0.g > 140) errs.push('el intercambio no dejó pollo con la misma proteína');

    // Agregar un alimento propio a Extras (el nombre con HTML se ve como texto)
    await p.click('[data-act="add"][data-slot="X"]'); await p.waitForTimeout(350);
    await p.click('#sheet [data-act="newfood"]');
    await p.fill('#nf-name', '<img src=x onerror="window.pwned=1">Pan integral');
    await p.fill('#nf-kcal', '250'); await p.fill('#nf-p', '10'); await p.fill('#nf-c', '45'); await p.fill('#nf-f', '3');
    await p.click('#sheet [data-act="savefood"]'); await p.waitForTimeout(200);
    await p.fill('#qty', '60');
    await p.click('#sheet [data-act="saveitem"]'); await p.waitForTimeout(300);
    if (await p.evaluate(() => window.pwned || document.querySelector('.meal img'))) errs.push('XSS: se interpretó HTML en el nombre');
    const extra = await p.$$eval('.meal .it-name', (a) => a[a.length - 1].textContent.trim());
    console.log(scheme, 'extra:', extra.slice(0, 60));
    if (!extra.includes('Pan integral')) errs.push('el extra no aparece en Hoy');

    // Agua: 3 vasos = 0.8 L (redondeado)
    await p.click('[data-act="cup"][data-i="2"]');
    if ((await p.evaluate(() => S.log[UI.date].water)) !== 750) errs.push('el agua no registra 750 ml');

    // Persistencia
    await p.reload(); await p.waitForTimeout(400);
    if ((await p.evaluate(() => S.log[UI.date].meals.X.items.length)) !== 1) errs.push('no se guardó el extra al recargar');

    // Plan: cambiar el miércoles a «Mañana» cambia el orden de las comidas
    await p.click('.tab[data-view="plan"]');
    await p.click('[data-act="wd"][data-i="2"]');
    await p.click('[data-act="ptype"][data-k="manana"]');
    const orden = await p.$$eval('.meal-t h3', (a) => a.map((x) => x.textContent));
    console.log(scheme, 'miércoles (mañana):', orden.join(' > '));
    if (orden[0] !== 'Snack pre-entreno') errs.push('con gym de mañana el snack no va primero');
    await p.click('[data-act="ptype"][data-k="descanso"]');
    await p.click('[data-act="wd"][data-i="0"]');
    await p.screenshot({ path: `${OUT}/macros-${scheme}-3-plan.png` });
    await p.locator('.meal').last().screenshot({ path: `${OUT}/macros-${scheme}-3-scoop.png` });

    // Compras
    await p.click('.tab[data-view="compras"]');
    await p.click('[data-act="shop"][data-id="0.0"]');
    const listos = await p.textContent('.shop-sum h3');
    console.log(scheme, 'compras:', listos);
    if (!listos.startsWith('1 de 26')) errs.push('la lista de compras no marca');
    await p.screenshot({ path: `${OUT}/macros-${scheme}-4-compras.png` });

    // Progreso: pesadas de 3 semanas y regla de ajuste
    await p.evaluate(() => {
      const t = todayStr();
      S.weights = [[20, 83.4], [18, 83.1], [16, 83.0], [13, 82.6], [11, 82.7], [9, 82.4], [6, 82.0], [4, 81.9], [2, 81.6]].map(([n, kg]) => ({ d: addDays(t, -n), kg }));
      S.waist = [{ d: addDays(t, -14), cm: 94.5 }];
      save();
    });
    await p.click('.tab[data-view="progreso"]');
    await p.fill('#w-kg', '81,4'); await p.click('[data-act="addw"]');
    await p.fill('#c-cm', '93.8'); await p.click('[data-act="addwaist"]');
    const estado = await p.textContent('.status');
    console.log(scheme, 'progreso:', (await p.textContent('.stat-big')).replace(/\s+/g, ' ').trim(), '|', estado);
    if ((await p.evaluate(() => S.weights.length)) !== 10) errs.push('no se guardó el peso con coma');
    if (!(await p.$('.rule.hit'))) errs.push('no se marca ninguna regla de ajuste');
    await p.screenshot({ path: `${OUT}/macros-${scheme}-5-progreso.png`, fullPage: true });

    // Guía y ajustes
    await p.click('.tab[data-view="guia"]');
    if (!(await p.textContent('#view')).includes('Intercambios')) errs.push('la guía no carga');
    await p.screenshot({ path: `${OUT}/macros-${scheme}-6-guia.png` });
    await p.click('[data-act="settings"]'); await p.waitForTimeout(350);
    await p.screenshot({ path: `${OUT}/macros-${scheme}-7-ajustes.png` });
    await ctx.close();
  }
  await b.close();
  console.log('errors:', JSON.stringify(errs));
})();
