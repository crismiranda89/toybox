// #1215 Atlas at home on the Mac, with the family's AI pictures: node tools/atlas-local.mjs [port=8833]
// Open http://127.0.0.1:8833/games/atlas/?jarvis=http://127.0.0.1:8833
// - serves this repo (read only), on 127.0.0.1 only
// - passes /api/atlas/family and /api/atlas/photo/* through to Jarvis (same origin for the page, so no CORS)
// - /api/atlas/variants: the Nano Banana results of the raptor kit (atlas-previews/raptors/nano-banana), so the family
//   card can switch Real life / Raptors / Neanderthals. These pictures never go into the repo or the public site.
//   Names: results/<NN>_<photo>_<A|B|C>.<ext> = raptors, _N = Neanderthals; the place comes from PLACE below.
import http from 'node:http'; import https from 'node:https'; import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KIT = process.env.ATLAS_KIT || '/Volumes/Samsung 990 PRO/Claude/atlas-previews/raptors/nano-banana';
const JARVIS = 'https://192.168.68.200:8444';
const PORT = +(process.argv[2] || 8833);
const PLACE = {   // kit photo -> the Jarvis place label it shows
  '01_mexico_chess': 'Playa del Carmen', '08_merida_family': 'Mérida', '02_spain_cambados_family': 'Cambados',
  '07_guimaraes_castle_family': 'Guimarães', '09_vieira_family_selfie': 'Vieira do Minho',
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.json': 'application/json', '.webp': 'image/webp', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const PIC = /^(\d\d_[a-z_]+?)_([ABCN])(?:_\d+)?\.(jpe?g|png|webp)$/i;

function variants() {
  const by = {};
  let files = [];
  try { files = fs.readdirSync(path.join(KIT, 'results')); } catch {}
  for (const f of files.sort()) {
    const m = f.match(PIC); if (!m || !PLACE[m[1]]) continue;
    const label = PLACE[m[1]], mode = m[2].toUpperCase() === 'N' ? 'neanderthal' : 'raptor';
    ((by[label] ||= {})[mode] ||= []).push('/kit/' + encodeURIComponent(f));
  }
  return { ok: true, places: Object.entries(by).map(([label, v]) => ({ label, ...v })) };
}
function send(r, code, type, body) { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); r.end(body); }
function file(r, f) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return send(r, 404, 'text/plain', '404');
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}

http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/api/atlas/variants') return send(r, 200, 'application/json', JSON.stringify(variants()));
  if (u.startsWith('/kit/')) {
    const name = path.basename(u.slice(5));
    if (!PIC.test(name)) return send(r, 404, 'text/plain', '404');
    return file(r, path.join(KIT, 'results', name));
  }
  if (u === '/api/atlas/family' || /^\/api\/atlas\/photo\/[A-Za-z0-9-]{1,64}$/.test(u)) {
    https.get(JARVIS + q.url.split('?')[0], { rejectUnauthorized: false, timeout: 5000 }, j => {
      r.writeHead(j.statusCode, { 'content-type': j.headers['content-type'] || 'application/octet-stream', 'cache-control': 'no-store' }); j.pipe(r);
    }).on('error', () => send(r, 502, 'text/plain', 'Jarvis not reachable'));
    return;
  }
  let p = u.endsWith('/') ? u + 'index.html' : u;
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT + path.sep) || f.includes(`${path.sep}.git`)) return send(r, 404, 'text/plain', '404');
  file(r, f);
}).listen(PORT, '127.0.0.1', () => console.log(`Atlas at home: http://127.0.0.1:${PORT}/games/atlas/?jarvis=http://127.0.0.1:${PORT}`));
