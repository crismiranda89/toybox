// Headless TV test: node tools/shot.mjs <page relative to repo> <out-prefix> [steps.json]
// Opens the page at 1920x1080 (TV size) in Chrome, replays pointer steps, takes screenshots,
// and prints console errors + timing. Steps file: [{"move":[x,y]}, {"glide":[[x,y],[x,y],ms]}, {"wait":ms},
// {"key":"ArrowRight"}, {"click":[x,y]}, {"shot":"name"}, {"eval":"js expression"}].
// Example: node tools/shot.mjs games/animal-cards/index.html /tmp/ac steps.json
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [, , page = 'index.html', out = path.join(os.tmpdir(), 'tb'), stepsFile] = process.argv;
const CHROME = (() => {
  const base = path.join(os.homedir(), '.cache/puppeteer/chrome');
  const v = fs.readdirSync(base).sort().pop();
  return path.join(base, v, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
})();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end('404'); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const port = srv.address().port;
const steps = stepsFile ? JSON.parse(fs.readFileSync(stepsFile, 'utf8')) : [{ wait: 1200 }, { shot: 'start' }];

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const pg = await browser.newPage();
await pg.setViewport({ width: 1920, height: 1080 });
const errors = [];
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
pg.on('pageerror', e => errors.push('pageerror: ' + e.message));
pg.on('requestfailed', q => errors.push('requestfailed: ' + q.url()));
const t0 = Date.now();
await pg.goto(`http://127.0.0.1:${port}/${page}`, { waitUntil: 'load' });
console.log('loaded in', Date.now() - t0, 'ms');
let n = 0;
for (const s of steps) {
  if (s.move) await pg.mouse.move(...s.move);
  if (s.glide) { const [[x0, y0], [x1, y1], ms = 600] = s.glide; const k = Math.max(2, Math.round(ms / 16)); for (let i = 0; i <= k; i++) { await pg.mouse.move(x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k); await new Promise(r => setTimeout(r, ms / k)); } }
  if (s.wait) await new Promise(r => setTimeout(r, s.wait));
  if (s.key) await pg.keyboard.press(s.key);
  if (s.click) await pg.mouse.click(...s.click);
  if (s.eval) console.log('eval', s.eval, '=>', JSON.stringify(await pg.evaluate(s.eval)));
  if (s.shot) { const f = `${out}-${String(++n).padStart(2, '0')}-${s.shot}.png`; await pg.screenshot({ path: f }); console.log('shot', f); }
}
const perf = await pg.evaluate(() => new Promise(res => { let c = 0; const t = performance.now(); (function f() { if (++c < 60) requestAnimationFrame(f); else res(Math.round(60000 / (performance.now() - t))); })(); }));
console.log('fps (headless, rough):', perf);
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close(); srv.close();
