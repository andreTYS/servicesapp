// Uso: node render.js preview  |  node render.js all
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'reel.html'), 'utf8').replace('__ICONS__', fs.readFileSync(path.join(dir, 'icons.json'), 'utf8')).replace('__BOXES__', fs.readFileSync(path.join(dir, 'boxes.json'), 'utf8'));
fs.writeFileSync(path.join(dir, 'reel.built.html'), html);
const FPS = 30, DUR = 31.2;
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.join(dir, 'reel.built.html'));
  await page.evaluate(() => window.ready);
  const mode = process.argv[2];
  if (mode === 'preview') {
    fs.mkdirSync(path.join(dir, 'preview'), { recursive: true });
    for (const t of [15.0]) {
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: path.join(dir, 'preview', `t${t}.jpg`), type: 'jpeg', quality: 80 });
    }
  } else {
    fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });
    for (let f = 0; f < Math.round(FPS * DUR); f++) {
      await page.evaluate(t => window.render(t), f / FPS);
      await page.screenshot({ path: path.join(dir, 'frames', `f${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 });
    }
  }
  console.log('errores:', errs);
  await b.close();
})();
