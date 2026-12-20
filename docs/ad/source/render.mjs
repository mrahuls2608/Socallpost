import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [mode, ...rest] = process.argv.slice(2);
const FPS = 30, DUR = 44.6;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://localhost:9100/ad.html');
await page.evaluate(() => window.ready);
if (mode === 'stills') {
  fs.mkdirSync('proof', { recursive: true });
  for (const t of rest.map(Number)) { await page.evaluate((t) => window.render(t), t); await page.screenshot({ path: `proof/t${t.toFixed(2)}.jpg`, quality: 80, type: 'jpeg' }); }
} else {
  const n = Math.round(DUR * FPS);
  const lo = mode === 'range' ? Math.floor(+rest[0] * FPS) : 0, hi = mode === 'range' ? Math.ceil(+rest[1] * FPS) : n;
  if (mode !== 'range') { fs.rmSync('frames', { recursive: true, force: true }); fs.mkdirSync('frames'); }
  for (let i = lo; i < Math.min(hi, n); i++) {
    await page.evaluate((t) => window.render(t), i / FPS);
    await page.screenshot({ path: `frames/${String(i).padStart(5, '0')}.jpg`, quality: 92, type: 'jpeg' });
    if (i % 150 === 0) console.log('frame', i, '/', n);
  }
}
console.log('errors', errs);
await browser.close();
