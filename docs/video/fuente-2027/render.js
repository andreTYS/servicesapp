// Uso: node render.js preview 0.1 3.7 ...  |  node render.js all
// VARIANT=metal usa metal.js (versión con "Whoop Yo' A$$ Boy", 35 s).
// Los cuadros van a ./frames (no se suben al repo).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = __dirname;
const metal = process.env.VARIANT === 'metal';
let html = fs.readFileSync(path.join(dir, 'reel.html'), 'utf8').replace('__ICONS__', fs.readFileSync(path.join(dir, 'icons.json'), 'utf8')).replace('__BOXES__', fs.readFileSync(path.join(dir, 'boxes.json'), 'utf8'));
if (metal) html = html.replace('</body>', '<script>' + fs.readFileSync(path.join(dir, 'metal.js'), 'utf8') + '</script>\n</body>');
fs.writeFileSync(path.join(dir, metal ? 'reel-metal.built.html' : 'reel.built.html'), html);
const FPS = 30, DUR = metal ? 35.0 : 31.2;
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.join(dir, metal ? 'reel-metal.built.html' : 'reel.built.html'));
  await page.evaluate(() => window.ready);
  const mode = process.argv[2];
  if (mode === 'preview') {
    const out = process.env.OUT || path.join(dir, 'preview');
    fs.mkdirSync(out, { recursive: true });
    for (const t of process.argv.slice(3).map(Number)) {
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: path.join(out, `t${t}.jpg`), type: 'jpeg', quality: 80 });
    }
  } else {
    const out = process.env.OUT || path.join(dir, 'frames');
    fs.mkdirSync(out, { recursive: true });
    for (let f = 0; f < Math.round(FPS * DUR); f++) {
      await page.evaluate(t => window.render(t), f / FPS);
      await page.screenshot({ path: path.join(out, `f${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 });
    }
  }
  console.log('errores:', errs);
  await b.close();
})();
