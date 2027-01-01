const { chromium, devices } = require('playwright');
const fs = require('fs');
const out = __dirname + '/shots/'; // créala antes: mkdir shots
const S = 596 / 390; // escala: px CSS del iPhone -> px de la pantalla del video
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const boxes = {};
  const hide = 'div.bg-amber-100.text-amber-900{display:none!important} header{position:static!important} nav[aria-label="Navegación principal"]{display:none!important}';
  const go = async (path) => {
    await page.goto('http://localhost:3000' + path, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: hide }); await page.waitForTimeout(300);
  };
  const box = async (name, loc) => { const r = await loc.boundingBox(); const y = await page.evaluate(() => scrollY);
    boxes[name] = { x: r.x * S, y: (r.y + y) * S, w: r.width * S, h: r.height * S }; };

  // barra inferior sola (se dibuja fija en el video)
  await page.goto('http://localhost:3000/pedido/q0', { waitUntil: 'networkidle' });
  await page.locator('nav[aria-label="Navegación principal"]').screenshot({ path: out + 'nav.png' });

  // 0: pedir con precio
  await go('/pedir?categoria=gasfiteria');
  await page.fill('#description', 'Gotea el caño de la cocina y el lavadero no desagua.');
  await page.getByRole('button', { name: 'S/ 60' }).click();
  await page.selectOption('#district', 'Moquegua (Cercado)');
  await page.fill('#phone', '987 654 321');
  await page.mouse.move(0, 0); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  await box('budget', page.locator('#budget').locator('..'));
  await box('pedirBtn', page.getByRole('button', { name: 'Pedir ofertas a maestros' }));
  await page.screenshot({ path: out + 'pedir.png', fullPage: true });

  // 1: ofertas recibidas
  await go('/pedido/q0');
  await box('elegir70', page.getByRole('button', { name: 'Elegir por S/ 70' }));
  await box('ofertasTitle', page.getByText('Ofertas de maestros'));
  await page.screenshot({ path: out + 'ofertas.png', fullPage: true });

  // 2: maestro elegido
  await page.getByRole('button', { name: 'Elegir por S/ 70' }).click();
  await page.getByText('Elegiste a tu maestro').waitFor();
  await page.addStyleTag({ content: hide }); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  await box('wa', page.getByRole('link', { name: 'Escribir por WhatsApp' }));
  await box('elegidoCard', page.getByText('Elegiste a tu maestro'));
  await page.screenshot({ path: out + 'elegido.png', fullPage: true });

  fs.writeFileSync(__dirname + '/boxes.json', JSON.stringify(boxes, null, 1));
  console.log(boxes);
  await b.close();
})();
