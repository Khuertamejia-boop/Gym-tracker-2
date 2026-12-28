// Prueba de navegador (Playwright). Se ejecuta con tests/run.sh.
// Actualización de la web de macros: de la v3 (sin recarga propia) a la actual, y de la actual a una siguiente
// (sola al volver, con el botón de Ajustes y sin interrumpir una hoja abierta). Los datos se conservan.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..', 'macros');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webmanifest: 'application/json' };
let mode = 'old';
const actual = +/VERSION = (\d+)/.exec(fs.readFileSync(ROOT + '/sw.js', 'utf8'))[1];
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0].slice(1) || 'index.html', body;
  try {
    if (mode === 'old') body = execSync(`git show 6108cf1:macros/${f}`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] });
    else {
      body = fs.readFileSync(path.join(ROOT, f));
      if (typeof mode === 'number' && /^(sw|app)\.js$/.test(f)) body = String(body).replace(/VERSION = \d+/, `VERSION = ${mode}`);
    }
  } catch (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()], 'cache-control': 'max-age=600' }); // como GitHub Pages
  r.end(body);
}).listen(8767);
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ ...devices['iPhone 13'], colorScheme: 'dark' })).newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  const ver = () => p.evaluate(() => (typeof APP_VERSION === 'undefined' ? 'vieja' : APP_VERSION)).catch(() => null);
  const espera = async (v, que) => {
    for (let i = 0; i < 40; i++) { if ((await ver()) === v) { await p.waitForTimeout(400); console.log('ok:', que); return; } await p.waitForTimeout(200); }
    errs.push(`${que}: quedó en ${await ver()}`);
  };
  const volver = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const app = +/APP_VERSION = (\d+)/.exec(fs.readFileSync(ROOT + '/app.js', 'utf8'))[1];
  if (app !== actual) errs.push('VERSION y APP_VERSION no coinciden');

  await p.goto('http://localhost:8767/');
  await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
  await p.waitForTimeout(800);
  await p.click('[data-act="done"][data-slot="A"]');
  mode = 'new';
  await p.reload().catch(() => {});
  await p.evaluate(() => navigator.serviceWorker.register('sw.js')).catch(() => {});
  await espera(actual, 'v3 → actual sin tocar nada');
  const fondo = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (fondo !== 'rgb(246, 246, 245)') errs.push('sigue oscura: ' + fondo);

  if (!(await p.evaluate(() => S.plan.every((d) => d.meals.E.items[0].f === 'whey')))) errs.push('el plan guardado no recibió el scoop');
  const abrir = async () => { await p.click('[data-act="settings"]'); await p.waitForTimeout(350); };
  await abrir();
  await p.click('#sheet [data-act="update"]'); await p.waitForTimeout(500);
  const aviso = await p.textContent('#toast'); console.log('aviso:', aviso);
  if (aviso !== 'Ya tienes la última versión') errs.push('aviso inesperado');
  await p.locator('#sheet [data-act="update"]').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${process.env.OUT}/macros-actualizar.png` });

  mode = actual + 1;
  await p.click('#sheet [data-act="update"]');
  await espera(actual + 1, 'botón de Ajustes');

  mode = actual + 2;
  await abrir(); await volver(); await p.waitForTimeout(2000);
  if ((await ver()) !== actual + 1) errs.push('recargó con una hoja abierta');
  await p.evaluate(() => closeSheet());
  await espera(actual + 2, 'al cerrar la hoja');

  mode = actual + 3;
  await volver();
  await espera(actual + 3, 'sola al volver a la app');
  if (!(await p.evaluate(() => Object.values(S.log)[0].meals.A.items.every((i) => i.done)))) errs.push('se perdieron datos');

  srv.close(); srv.closeAllConnections();
  await p.reload(); console.log('sin internet abre en:', await ver());
  await abrir(); await p.click('#sheet [data-act="update"]'); await p.waitForTimeout(500);
  console.log('aviso sin internet:', await p.textContent('#toast'));
  await b.close();
  console.log('errors:', JSON.stringify(errs));
})();
