// Paint latency test: node tools/paint-lag.mjs [letter|paint] [cpuSlowdown=6]
// Opens the game at 1920x1080 with the CPU slowed down (rough stand-in for the TV), glides the pointer onto the
// drawing area like a child would (fast travel in, then slow scribble), and reports:
//  - how long after the pointer reaches the drawing area the first paint shows up (ms, and how far it travelled)
//  - pointermove handler cost and frame times while painting
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [, , which = 'letter', slow = '6'] = process.argv;
const PAGE = which === 'paint' ? 'games/paint/index.html' : 'games/letter-paint/index.html';
const CHROME = (() => {
  const base = path.join(os.homedir(), '.cache/puppeteer/chrome');
  const v = fs.readdirSync(base).sort().pop();
  return path.join(base, v, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
})();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const pg = await browser.newPage();
await pg.setViewport({ width: 1920, height: 1080 });
await pg.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });
await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`, { waitUntil: 'load' });
await new Promise(r => setTimeout(r, 1500));
const cdp = await pg.createCDPSession();
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +slow });

// where to paint: Letter Paint = a point on the letter; Magic Paint = middle of the canvas
const target = await pg.evaluate(w => {
  if (w === 'letter') {
    const s = document.getElementById('stage').getBoundingClientRect();
    const pc = document.getElementById('paint');
    // find a letter pixel from the mask grid exposed by the outline canvas (non-transparent)
    const o = document.getElementById('outline'), c = o.getContext('2d'), d = c.getImageData(0, 0, o.width, o.height).data;
    let best = null;
    for (let y = 200; y < o.height - 200 && !best; y += 8) for (let x = 200; x < o.width - 200; x += 8) if (d[(y * o.width + x) * 4 + 3] > 200) { best = [x, y]; break; }
    const [x, y] = best || [o.width / 2, o.height / 2];
    return { x: s.left + x / pc.width * s.width, y: s.top + y / pc.height * s.height, cv: 'paint' };
  }
  const s = document.getElementById('stage') || document.querySelector('canvas');
  const r = s.getBoundingClientRect();
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.45, cv: null };
}, which);

// instrument: time spent in pointermove listeners, frame gaps, and the first time ink appears
await pg.evaluate(() => {
  window.__lag = { moves: 0, handlerMs: 0, maxHandler: 0, frames: [], firstInk: 0 };
  const L = window.__lag;
  addEventListener('pointermove', () => { L.t0 = performance.now(); }, { capture: true });
  addEventListener('pointermove', () => { const d = performance.now() - L.t0; L.moves++; L.handlerMs += d; L.maxHandler = Math.max(L.maxHandler, d); }, { capture: false });
  let last = performance.now();
  (function f(t) { L.frames.push(t - last); last = t; requestAnimationFrame(f); })(last);
});
const inkCount = () => pg.evaluate(() => {
  const cs = [...document.querySelectorAll('canvas')].filter(c => c.width > 300);
  let n = 0;
  for (const c of cs) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 64) if (d[i] > 0 && (d[i - 3] + d[i - 2] + d[i - 1]) < 700) n++; }
  return n;
});
const ink0 = await inkCount();

// fast travel in from the right toolbar (like coming back from a colour), then slow scribble on the spot
const start = [1800, target.y];
const steps = 20;
for (let i = 0; i <= steps; i++) { await pg.mouse.move(start[0] + (target.x - start[0]) * i / steps, target.y); await new Promise(r => setTimeout(r, 8)); }
const tArrive = Date.now();
let firstInk = 0, travelled = 0, px = target.x, py = target.y;
for (let i = 0; i < 240; i++) {
  const x = target.x + Math.sin(i / 6) * 40, y = target.y + i * 0.6;
  travelled += Math.hypot(x - px, y - py); px = x; py = y;
  await pg.mouse.move(x, y);
  await new Promise(r => setTimeout(r, 16));
  if (!firstInk && i % 3 === 0) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const n = await inkCount();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +slow });
    if (n > ink0 + 5) { firstInk = Date.now() - tArrive; break; }
  }
}
// steady scribble for frame timing
await pg.evaluate(() => { window.__lag.frames = []; window.__lag.moves = 0; window.__lag.handlerMs = 0; window.__lag.maxHandler = 0; });
for (let i = 0; i < 120; i++) { await pg.mouse.move(target.x + Math.sin(i / 5) * 60, target.y + Math.cos(i / 7) * 60); await new Promise(r => setTimeout(r, 16)); }
const L = await pg.evaluate(() => window.__lag);
const fr = L.frames.slice(2).sort((a, b) => a - b);
const pct = p => fr.length ? fr[Math.min(fr.length - 1, Math.floor(fr.length * p))].toFixed(1) : '-';
console.log(JSON.stringify({
  game: which, cpuSlowdown: +slow,
  firstInkMs: firstInk || 'none within 4 s', travelledPx: Math.round(travelled),
  moveHandlerAvgMs: +(L.handlerMs / Math.max(1, L.moves)).toFixed(2), moveHandlerMaxMs: +L.maxHandler.toFixed(1),
  frameMs: { p50: pct(0.5), p90: pct(0.9), max: pct(0.999) },
}));
await browser.close(); srv.close();
