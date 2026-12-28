// Prueba de navegador (Playwright). Se ejecuta con tests/run.sh.
// Web de macros (macros/): resumen del día, marcar comidas, intercambiar y agregar alimentos,
// tipo de día, repetir en el plan semanal, compras y progreso. Siempre en modo claro, aunque el iPhone esté en oscuro.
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
    if (fondo !== 'rgb(246, 246, 245)') errs.push('la web no se ve en modo claro con el teléfono en ' + scheme);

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
      return [r(s.plan[0]), r(s.plan[1]), r(s.log[addDays(todayStr(), -1)]), r(s.log[todayStr()]), s.goals.p, s.goals.c, s.log[todayStr()].meals.A.items.every((i) => i.done), s.log[todayStr()].meals.E.items.some((i) => i.done)].join(' ; ');
    });
    console.log(scheme, 'migración:', mig);
    if (mig !== 'huevo100 | whey30+yogur150 ; huevo100 | whey30+yogur180 ; huevo100+clara99 | yogur250 ; huevo100+clara99 | whey30+yogur150 ; 178 ; 200 ; true ; false') errs.push('migración incorrecta');

    // Hoy: nada comido al empezar; al marcar el desayuno suma 481 kcal
    const comido = async () => (await p.textContent('.sum-k b')).trim();
    if ((await comido()) !== '0') errs.push('el día no empieza en 0 kcal comidas');
    if ((await p.$$('.tab')).length !== 3) errs.push('no hay 3 pestañas');
    await p.click('[data-act="check"][data-slot="A"][data-i="0"]');
    if ((await comido()) !== '190') errs.push('marcar solo la avena no suma 190 kcal');
    await p.click('[data-act="done"][data-slot="A"]');
    console.log(scheme, 'comido tras desayuno:', await comido());
    if ((await comido()) !== '481') errs.push('el desayuno no suma 481 kcal');
    await p.screenshot({ path: `${OUT}/macros-${scheme}-1-hoy.png` });
    await p.screenshot({ path: `${OUT}/macros-${scheme}-1-hoy-completo.png`, fullPage: true });

    // Resumen fijo al bajar
    await p.evaluate(() => window.scrollTo(0, 700)); await p.waitForTimeout(450);
    if (!(await p.isVisible('#mini'))) errs.push('no aparece el resumen fijo al bajar');
    await p.screenshot({ path: `${OUT}/macros-${scheme}-1-hoy-bajando.png` });
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(350);
    if (await p.isVisible('#mini')) errs.push('el resumen fijo no se esconde arriba');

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

    // Agua: 4 vasos menos 1
    for (const n of ['250', '250', '250', '250', '-250']) await p.click(`[data-act="water"][data-n="${n}"]`);
    if ((await p.evaluate(() => S.log[UI.date].water)) !== 750) errs.push('el agua no registra 750 ml');

    // Persistencia
    await p.reload(); await p.waitForTimeout(400);
    if ((await p.evaluate(() => S.log[UI.date].meals.X.items.length)) !== 1) errs.push('no se guardó el extra al recargar');

    // Tipo de día: solo hoy, y luego «todos los…» en el plan de la semana
    const elegir = async (k, repetir) => {
      await p.click('[data-act="daytype"]'); await p.waitForTimeout(350);
      await p.click(`#sheet [data-act="picktype"][data-k="${k}"]`);
      if (repetir) await p.click('#sheet [data-act="rep"]');
      await p.screenshot({ path: `${OUT}/macros-${scheme}-3-tipo.png` });
      await p.click('#sheet [data-act="settype"]'); await p.waitForTimeout(300);
    };
    const tipoPlan = () => p.evaluate(() => S.plan[wdOf(UI.date)].type);
    const antes = await tipoPlan();
    await elegir('manana', false);
    const orden = await p.$$eval('.meal-h h3', (a) => a.map((x) => x.textContent));
    console.log(scheme, 'gym de mañana:', orden.join(' > '));
    if (orden[0] !== 'Snack pre-entreno') errs.push('con gym de mañana el snack no va primero');
    if ((await tipoPlan()) !== antes) errs.push('cambiar solo hoy tocó el plan');
    await elegir('noche', true);
    if ((await tipoPlan()) !== 'noche') errs.push('«todos los…» no cambió el plan');

    // Repetir una comida: cambia ese día de la semana y ningún otro
    await p.click('[data-act="item"][data-slot="D"][data-i="0"]'); await p.waitForTimeout(350);
    await p.fill('#qty', '100'); await p.click('#sheet [data-act="rep"]');
    await p.click('#sheet [data-act="saveitem"]'); await p.waitForTimeout(300);
    const rep = await p.evaluate(() => S.plan.filter((d) => d.meals.D.items[0].g === 100).length + JSON.stringify(S.plan[wdOf(UI.date)].meals.D.items[0]));
    console.log(scheme, 'repetir:', rep);
    if (rep !== '1{"f":"platano","g":100}') errs.push('repetir la comida no quedó bien en el plan');

    // Otro día de la semana se ve sin nada marcado
    await p.click('[data-act="week"][data-n="7"]');
    if ((await comido()) !== '0') errs.push('la semana siguiente no empieza en 0');
    await p.click('.tab[data-view="hoy"]');
    if ((await p.textContent('h1')) !== 'Hoy') errs.push('tocar Hoy no vuelve a hoy');

    // Compras
    await p.click('.tab[data-view="compras"]');
    await p.click('[data-act="shop"][data-id="0.0"]');
    const listos = await p.textContent('.shop h3');
    console.log(scheme, 'compras:', listos);
    if (listos !== 'Faltan 25 de 26') errs.push('la lista de compras no marca');
    // Debe verse entera sin bajar en un iPhone Pro Max (descontando la barra de estado y el borde inferior)
    const antesVp = p.viewportSize();
    await p.setViewportSize({ width: 430, height: 856 }); await p.waitForTimeout(200);
    const cabe = await p.evaluate(() => {
      const cut = [...document.querySelectorAll('.si b, .si small')].filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent);
      const ids = SHOPPING.flatMap(([, i]) => i.map((x) => x[0]));
      return { sobra: Math.round(document.querySelector('.tabbar nav').getBoundingClientRect().top - [...document.querySelectorAll('.si')].pop().getBoundingClientRect().bottom), cut, unicos: new Set(ids).size };
    });
    console.log(scheme, 'compras en una pantalla:', JSON.stringify(cabe));
    if (cabe.sobra < 0 || cabe.unicos !== 26) errs.push('la lista de compras no entra en una pantalla');
    await p.screenshot({ path: `${OUT}/macros-${scheme}-4-compras.png` });
    await p.setViewportSize(antesVp);

    // Progreso: pesadas de 3 semanas y regla de ajuste
    await p.evaluate(() => {
      const t = todayStr();
      S.weights = [[20, 83.4], [18, 83.1], [16, 83.0], [13, 82.6], [11, 82.7], [9, 82.4], [6, 82.0], [4, 81.9], [2, 81.6]].map(([n, kg]) => ({ d: addDays(t, -n), kg }));
      S.waist = [{ d: addDays(t, -14), cm: 94.5 }];
      save();
    });
    await p.click('.tab[data-view="progreso"]');
    const anotar = async (m, v) => {
      await p.click(`[data-act="log"][data-m="${m}"]`); await p.waitForTimeout(350);
      await p.fill('#lv', v);
      if (m === 'kg') await p.screenshot({ path: `${OUT}/macros-${scheme}-5-anotar.png` });
      await p.click('#sheet [data-act="savelog"]'); await p.waitForTimeout(300);
    };
    await anotar('kg', '5');
    if ((await p.evaluate(() => S.weights.length)) !== 9) errs.push('guardó un peso imposible');
    await p.click('#sheet .sheet-bg', { position: { x: 20, y: 20 } }); await p.waitForTimeout(350);
    await anotar('kg', '81,4'); await anotar('cm', '93.8');
    const estado = await p.textContent('.status');
    console.log(scheme, 'progreso:', (await p.textContent('.stat-big')).replace(/\s+/g, ' ').trim(), '|', estado);
    if ((await p.evaluate(() => S.weights.find((w) => w.d === todayStr()).kg)) !== 81.4) errs.push('no se guardó el peso con coma');
    if (!(await p.$('.rule.hit'))) errs.push('no se marca ninguna regla de ajuste');
    // Borrar un registro desde la misma ventana
    await p.click('[data-act="log"][data-m="cm"]'); await p.waitForTimeout(350);
    await p.click('#sheet [data-act="dellog"]');
    if ((await p.evaluate(() => S.waist.length)) !== 1) errs.push('no se borró el registro');
    await p.click('#sheet [data-act="savelog"]'); await p.waitForTimeout(350);
    // Promedio de lo comido: solo días pasados con comidas marcadas
    await p.evaluate(() => { const d = dayFromPlan(0); d.meals.A.items.forEach((i) => { i.done = true; }); S.log[addDays(todayStr(), -2)] = d; save(); render(); });
    const come = await p.textContent('.duo .card:last-child');
    if (!/481/.test(come) || !/1 día/.test(come)) errs.push('promedio de comidas incorrecto: ' + come);
    // Todo a la vista en un iPhone Pro Max, con datos y recién empezando
    await p.setViewportSize({ width: 430, height: 856 }); await p.waitForTimeout(2000);
    const sobra = () => p.evaluate(() => Math.round(document.querySelector('.tabbar nav').getBoundingClientRect().top - [...document.querySelectorAll('#view .card')].pop().getBoundingClientRect().bottom));
    const s1 = await sobra();
    await p.screenshot({ path: `${OUT}/macros-${scheme}-5-progreso.png` });
    await p.evaluate(() => { window.bk = [S.weights, S.waist, S.log]; S.weights = []; S.waist = []; S.log = {}; render(); });
    const s2 = await sobra();
    await p.screenshot({ path: `${OUT}/macros-${scheme}-5-progreso-vacio.png` });
    await p.evaluate(() => { [S.weights, S.waist, S.log] = window.bk; render(); });
    console.log(scheme, 'progreso en una pantalla, sobra:', s1, s2);
    if (s1 < 0 || s2 < 0) errs.push('Progreso no entra en una pantalla');

    // Ajustes
    await p.click('[data-act="settings"]'); await p.waitForTimeout(350);
    await p.screenshot({ path: `${OUT}/macros-${scheme}-6-ajustes.png` });
    await ctx.close();
  }
  await b.close();
  console.log('errors:', JSON.stringify(errs));
})();
