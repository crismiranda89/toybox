// Phone screenshot: node tools/phone-shot.mjs <page> <out.png> [width=390] [height=844]
// Serves the repo locally and opens the page as a touch phone (so the html.phone layout kicks in), full-page shot.
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [, , page = 'index.html', out = 'phone.png', w = '390', h = '844'] = process.argv;
const base = path.join(os.homedir(), '.cache/puppeteer/chrome'), v = fs.readdirSync(base).sort().pop();
const CHROME = path.join(base, v, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const pg = await browser.newPage();
await pg.emulate({ viewport: { width: +w, height: +h, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' });
await pg.goto(`http://127.0.0.1:${srv.address().port}/${page}`, { waitUntil: 'load' });
await new Promise(r => setTimeout(r, 1200));
const info = await pg.evaluate(() => ({ phone: document.documentElement.classList.contains('phone'), vw: innerWidth,
  scrollW: document.documentElement.scrollWidth, tiles: [...document.querySelectorAll('.shelf .tile')].map(t => { const r = t.getBoundingClientRect(); return [t.textContent.trim().replace(/\s+/g, ' ').slice(0, 30), Math.round(r.width), Math.round(r.height)]; }) }));
console.log(JSON.stringify(info));
await pg.screenshot({ path: out, fullPage: true });
await browser.close(); srv.close();
