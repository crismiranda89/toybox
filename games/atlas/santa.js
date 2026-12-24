// Santa mode (December to 6 January): follow Santa around the real globe on Christmas night.
// The route is a fixed timetable in UTC, so the TV only needs its clock: each stop is near 23:00 local time,
// moving west, and Santa is in Guimarães on 24 December at 23:00 (Portugal = UTC in winter).
// ?level=santa opens it any day; ?now=2026-12-24T23:00Z fakes the clock (it keeps ticking); ?trip=1 plays the trip.
import * as THREE from './vendor/three.module.min.js';
import { ctx, register, makeHit, place, project, glowTex, go } from './core.js';
import { makeEarth, ll, yawFor } from './earth.js';

const T = window.Toybox;

// id, arrive, leave (hours after 24 Dec 00:00 UTC), lon, lat, name
const POLE = [-20, 88];
export const STOPS = [
  ['kiritimati', 8.95, 9.1, -157.4, 1.9, ['Kiritimati', 'Kiritimati']],
  ['auckland', 9.95, 10.15, 174.8, -36.8, ['Auckland, na Nova Zelândia', 'Auckland, New Zealand']],
  ['fiji', 11.0, 11.15, 178.4, -18.1, ['Ilhas Fiji', 'the Fiji Islands']],
  ['sydney', 11.95, 12.2, 151.2, -33.9, ['Sydney, na Austrália', 'Sydney, Australia']],
  ['toquio', 13.9, 14.2, 139.7, 35.7, ['Tóquio, no Japão', 'Tokyo, Japan']],
  ['pequim', 14.95, 15.2, 116.4, 39.9, ['Pequim, na China', 'Beijing, China']],
  ['banguecoque', 15.95, 16.15, 100.5, 13.8, ['Banguecoque, na Tailândia', 'Bangkok, Thailand']],
  ['deli', 17.4, 17.65, 77.2, 28.6, ['Nova Deli, na Índia', 'New Delhi, India']],
  ['dubai', 18.9, 19.1, 55.3, 25.2, ['Dubai', 'Dubai']],
  ['nairobi', 19.95, 20.15, 36.8, -1.3, ['Nairobi, no Quénia', 'Nairobi, Kenya']],
  ['cairo', 20.85, 21.05, 31.2, 30.0, ['Cairo, no Egito', 'Cairo, Egypt']],
  ['roma', 21.5, 21.65, 12.5, 41.9, ['Roma, em Itália', 'Rome, Italy']],
  ['paris', 21.95, 22.1, 2.35, 48.9, ['Paris, em França', 'Paris, France']],
  ['madrid', 22.35, 22.5, -3.7, 40.4, ['Madrid, em Espanha', 'Madrid, Spain']],
  ['lisboa', 22.68, 22.8, -9.1, 38.7, ['Lisboa', 'Lisbon']],
  ['guimaraes', 22.95, 23.3, -8.29, 41.44, ['Guimarães', 'Guimarães']],
  ['acores', 23.9, 24.1, -25.7, 37.7, ['Açores', 'the Azores']],
  ['rio', 25.9, 26.15, -43.2, -22.9, ['Rio de Janeiro, no Brasil', 'Rio de Janeiro, Brazil']],
  ['novaiorque', 27.9, 28.15, -74.0, 40.7, ['Nova Iorque', 'New York']],
  ['mexico', 28.95, 29.15, -99.1, 19.4, ['Cidade do México', 'Mexico City']],
  ['losangeles', 30.9, 31.1, -118.2, 34.0, ['Los Angeles', 'Los Angeles']],
  ['alasca', 31.95, 32.1, -149.9, 61.2, ['Alasca', 'Alaska']],
  ['havai', 32.95, 33.15, -157.9, 21.3, ['Havai', 'Hawaii']],
].map(([id, a, b, lon, lat, n]) => ({ id, a, b, v: ll(lon, lat), name: { pt: n[0], en: n[1] } }));
const START = 8.3, END = 34.2, HOME = STOPS.find(s => s.id === 'guimaraes'), poleV = ll(...POLE);

const skew = ctx.Q.get('now') ? Date.parse(ctx.Q.get('now')) - Date.now() : 0;
const clock = () => Date.now() + (skew || 0);
const seasonYear = () => { const d = new Date(clock()); return d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; };
const eve = () => Date.UTC(seasonYear(), 11, 24);
const hoursNow = () => (clock() - eve()) / 3.6e6;
export function inSeason() { const d = new Date(clock()), m = d.getUTCMonth(), day = d.getUTCDate(); return m === 11 || (m === 0 && day <= 6); }

const _q = new THREE.Vector3();
function slerp(a, b, k) {
  const w = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))); if (w < 1e-4) return _q.copy(a);
  const s = Math.sin(w); return _q.copy(a).multiplyScalar(Math.sin((1 - k) * w) / s).addScaledVector(b, Math.sin(k * w) / s);
}
// where Santa is at hour h → {v (unit vector), at (stop) | to (next stop) | pole: 'before'|'after', leg, k}
export function where(h) {
  if (h < START) return { v: _q.copy(poleV), pole: 'before', leg: 0, k: 0 };
  if (h >= END) return { v: _q.copy(poleV), pole: 'after', leg: STOPS.length + 1, k: 0 };
  let from = poleV, t0 = START;
  for (let i = 0; i < STOPS.length; i++) {
    const s = STOPS[i];
    if (h < s.a) { const k = (h - t0) / (s.a - t0); return { v: slerp(from, s.v, k * k * (3 - 2 * k)), to: s, leg: i, k: k * k * (3 - 2 * k) }; }
    if (h < s.b) return { v: _q.copy(s.v), at: s, leg: i + 1, k: 0 };
    from = s.v; t0 = s.b;
  }
  const k = (h - t0) / (END - t0); return { v: slerp(from, poleV, k), toPole: true, leg: STOPS.length, k };
}
const lonLat = v => [Math.atan2(v.z, -v.x) * 180 / Math.PI - 180, Math.asin(Math.max(-1, Math.min(1, v.y))) * 180 / Math.PI];

// ---------- voice: recorded pt-PT clips, the device's voice for English ----------
let lines = null, player = null;
const linesReady = fetch('santa-lines.json').then(r => r.json()).then(j => { lines = j; }).catch(() => {});
function hush() { if (player) { player.pause(); player = null; } }
async function say(key) {
  await linesReady; hush();
  const l = lines?.[key]; if (!l || ctx.name !== 'santa') return;
  if (T.lang !== 'pt') return T.speak(l[1]);
  player = new Audio(`audio/santa/${key}.mp3`); player.play().catch(() => T.speak(l[0]));
}
// sleigh bells: "Jingle Bells" (J. Pierpont, 1857, public domain)
function jingle() {
  const ac = T._ac; if (!ac || ac.state !== 'running') return;
  const n = [[659, 1], [659, 1], [659, 2], [659, 1], [659, 1], [659, 2], [659, 1], [784, 1], [523, 1.5], [587, .5], [659, 3]];
  let t = ac.currentTime + 0.05;
  for (const [f, d] of n) {
    for (const [m, g] of [[1, .07], [2.76, .022], [5.4, .01]]) {
      const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f * m; o.connect(a); a.connect(ac.destination);
      a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0004, t + 0.7); o.start(t); o.stop(t + 0.75);
    }
    t += d * 0.2;
  }
}

// ---------- drawings ----------
const deer = (x, red) => `<g transform="translate(${x} 0)"><g class="legs"><path d="M52 92 l-16 26 M60 94 l-6 28 M92 92 l14 26 M86 94 l4 28" stroke="#7a4a26" stroke-width="7" stroke-linecap="round" fill="none"/></g>
  <ellipse cx="72" cy="80" rx="34" ry="19" fill="#a8693a"/><ellipse cx="72" cy="88" rx="24" ry="9" fill="#c58a57"/><path d="M104 70 q12 -4 10 -14" stroke="#f5e6d3" stroke-width="8" stroke-linecap="round" fill="none"/>
  <path d="M50 80 L30 46 L46 40 L66 66z" fill="#a8693a"/><ellipse cx="28" cy="44" rx="20" ry="13" fill="#b87545" transform="rotate(-14 28 44)"/>
  <path d="M36 32 q2 -20 -10 -26 M34 20 q-10 0 -14 -8 M42 32 q8 -16 2 -28 M45 18 q10 -2 12 -10" stroke="#e8cfa6" stroke-width="5" stroke-linecap="round" fill="none"/>
  <circle cx="30" cy="40" r="3.4" fill="#22130a"/><circle cx="9" cy="48" r="${red ? 8 : 5}" fill="${red ? '#ff3b30' : '#3a2314'}"/>${red ? '<circle cx="9" cy="48" r="15" fill="#ff5a40" opacity=".35"/>' : ''}
  <path d="M50 62 q10 10 18 2" stroke="#d3212c" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="58" cy="72" r="5" fill="#ffd34d"/></g>`;
const SLEIGH = `<svg viewBox="-12 -8 470 170" aria-hidden="true">${deer(0, true)}${deer(118)}
  <path d="M60 68 Q190 60 300 86 M178 68 Q250 64 300 86" stroke="#ffd34d" stroke-width="3.5" fill="none"/>
  <path d="M316 40 q-8 -26 26 -34 q40 -8 66 18 q22 22 14 50 l-60 6z" fill="#8a5a2b"/><path d="M340 12 l12 -14 14 10z" fill="#6d4420"/>
  <rect x="376" y="16" width="30" height="28" rx="4" fill="#2fa866"/><path d="M391 16v28M376 30h30" stroke="#ffe9a8" stroke-width="5"/><rect x="404" y="34" width="28" height="26" rx="4" fill="#3b7de0"/><path d="M418 34v26M404 47h28" stroke="#fff" stroke-width="5"/>
  <path d="M322 92 q-6 -46 22 -48 q32 -2 34 48z" fill="#d3212c"/><rect x="320" y="78" width="58" height="9" fill="#2a1a14"/><rect x="342" y="76" width="15" height="13" rx="2" fill="#ffd34d"/>
  <circle cx="340" cy="34" r="17" fill="#ffd9bd"/><path d="M322 36 q-2 32 20 30 q20 -2 16 -32 q-8 12 -18 8 q-10 4 -18 -6z" fill="#fff"/><circle cx="325" cy="35" r="5" fill="#f39a86"/><circle cx="334" cy="29" r="2.8" fill="#22130a"/>
  <path d="M324 22 q12 -34 46 -10 q-10 0 -12 14z" fill="#d3212c"/><rect x="320" y="18" width="42" height="10" rx="5" fill="#fff"/><circle cx="372" cy="14" r="8" fill="#fff"/><path d="M328 62 q-18 4 -26 18" stroke="#d3212c" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="301" cy="83" r="8" fill="#fff"/>
  <path d="M296 88 q-22 -4 -20 -26 q-14 30 14 48 q20 16 60 16 h66 q30 -4 30 -50 q-24 16 -62 14z" fill="#c21a26"/><path d="M296 88 q40 6 88 2 q38 2 62 -14" stroke="#ffd34d" stroke-width="7" fill="none"/>
  <path d="M320 124 l-6 16 M404 124 l6 16 M270 128 q4 14 24 14 h140 q14 0 18 -10" stroke="#ffd34d" stroke-width="6" stroke-linecap="round" fill="none"/></svg>`;
const GIFT = `<svg viewBox="0 0 40 40"><rect x="5" y="14" width="30" height="23" rx="3" fill="#e2323c"/><rect x="3" y="10" width="34" height="9" rx="3" fill="#f0505a"/><path d="M20 10v27" stroke="#ffe08a" stroke-width="6"/><path d="M20 10q-12 0 -9 -7q6 -2 9 7q3 -9 9 -7q3 7 -9 7" fill="#ffe08a"/></svg>`;
const HOUSE = `<svg viewBox="0 0 220 170" aria-hidden="true"><ellipse cx="110" cy="150" rx="106" ry="18" fill="#e9f3ff"/><rect x="50" y="76" width="120" height="72" fill="#a5562c"/><path d="M50 92h120M50 110h120M50 128h120" stroke="#843f1c" stroke-width="4"/><path d="M34 84 L110 22 L186 84 q-10 12 -20 2 q-10 12 -20 1 q-10 12 -20 0 q-10 12 -20 0 q-10 12 -20 0 q-10 12 -20 0 q-10 10 -32 -3z" fill="#fff"/>
  <rect x="140" y="26" width="20" height="30" fill="#843f1c"/><rect x="136" y="20" width="28" height="10" rx="5" fill="#fff"/><rect x="94" y="102" width="32" height="46" rx="14" fill="#c21a26"/><circle cx="119" cy="126" r="3" fill="#ffd34d"/><rect x="62" y="98" width="24" height="24" rx="3" fill="#ffe487"/><rect x="134" y="98" width="24" height="24" rx="3" fill="#ffe487"/><path d="M74 98v24M62 110h24M146 98v24M134 110h24" stroke="#843f1c" stroke-width="3"/>
  <path d="M16 148 l18 -44 18 44z" fill="#2c8a57"/><path d="M182 148 l16 -38 16 38z" fill="#2c8a57"/><circle cx="110" cy="66" r="9" fill="#ffe487"/></svg>`;

const css = document.createElement('style');
css.textContent = `
  #santaUI { position: absolute; inset: 0; z-index: 8; pointer-events: none; display: none; }
  body[data-level="santa"] #santaUI { display: block; }
  body[data-level="santa"] .hit.country, body[data-level="santa"] #playToggle, body[data-level="santa"] #storyToggle, body:not(.xmas) #santaToggle { display: none !important; }
  #santaToggle svg { opacity: 1 !important; }
  .sa-top { position: absolute; left: 50%; top: 32px; transform: translateX(-50%); text-align: center; padding: 18px 46px 20px; border-radius: 44px; background: rgba(10,18,44,.80); border: 3px solid rgba(255,214,110,.75); white-space: nowrap; color: #fff; }
  .sa-top b { display: block; font-size: 50px; line-height: 1.15; font-weight: 800; } .sa-top span { display: block; margin-top: 6px; font-size: 30px; color: #ffe6a3; font-weight: 700; }
  .sa-home { position: absolute; right: 36px; top: 250px; width: 330px; box-sizing: border-box; padding: 22px 24px; border-radius: 34px; background: rgba(170,22,34,.90); border: 3px solid rgba(255,255,255,.55); color: #fff; text-align: center; }
  .sa-home b { display: block; font-size: 38px; } .sa-home i { display: block; font-style: normal; font-size: 52px; white-space: nowrap; font-weight: 800; line-height: 1.15; } .sa-home span { font-size: 27px; font-weight: 700; }
  .hit.santa svg { width: 100%; height: 100%; display: block; overflow: visible; filter: drop-shadow(0 0 12px rgba(255,226,150,.65)); }
  .hit.santa .fly { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); } .hit.santa .bob { animation: saBob 2.4s ease-in-out infinite; }
  .hit.santa.east .fly { transform: translateY(-50%) scaleX(-1); } .hit.santa .legs { animation: saLegs .5s ease-in-out infinite alternate; transform-origin: 72px 88px; }
  .hit.santa .gf { position: absolute; left: 76%; top: 62%; width: 52px; height: 52px; opacity: 0; } .hit.santa.drop .gf { animation: saDrop 2.7s linear infinite; }
  .hit.santa.drop .gf:nth-of-type(3) { animation-delay: .9s; margin-left: 34px; } .hit.santa.drop .gf:nth-of-type(4) { animation-delay: 1.8s; margin-left: -34px; }
  .hit.santa.east .gf { left: 12%; }
  .hit.pole { pointer-events: none; } .hit.pole svg { width: 100%; height: 100%; }
  .hit.trip { border-radius: 34px; background: rgba(10,18,44,.85); border: 4px solid rgba(255,214,110,.8); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; font-size: 32px; font-weight: 800; text-align: center; line-height: 1.1; }
  .hit.trip svg { width: 84px; height: 84px; } .hit.trip.tb-hover { border-color: #ffe14d; background: rgba(40,58,110,.92); }
  @keyframes saBob { 0%,100% { transform: translateY(-9px) rotate(1.5deg); } 50% { transform: translateY(9px) rotate(-2deg); } }
  @keyframes saLegs { from { transform: skewX(-13deg); } to { transform: skewX(13deg); } }
  @keyframes saDrop { 0% { opacity: 0; transform: translateY(0) scale(1); } 10% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(190px) scale(.35) rotate(50deg); } }`;
document.head.appendChild(css);

const ui = document.createElement('div'); ui.id = 'santaUI';
ui.innerHTML = '<div class="sa-top"><b></b><span></span></div><div class="sa-home"><b></b><i></i><span></span></div>';
document.getElementById('hits').before(ui);
const el = s => ui.querySelector(s);
const setText = (n, s) => { if (n.textContent !== s) n.textContent = s; };

// the button in the bottom bar (only in season)
document.body.classList.toggle('xmas', inSeason() || ctx.Q.get('santa') === '1' || ctx.Q.get('level') === 'santa');
const btn = document.createElement('div'); btn.className = 'tb-mode'; btn.id = 'santaToggle'; btn.dataset.dwell = '1200';
btn.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 34 Q12 8 32 8 q10 2 10 16 q-6 -6 -9 -4 l3 14z" fill="#e2323c"/><rect x="4" y="32" width="36" height="9" rx="4.5" fill="#fff"/><circle cx="42" cy="26" r="5" fill="#fff"/></svg><span class="tb-label"></span>`;
document.querySelector('.tb-bar .tb-left').appendChild(btn);
btn.addEventListener('choose', () => go(ctx.name === 'santa' ? 'earth' : 'santa'));
const L = (pt, en) => T.lang === 'pt' ? pt : en;
const label = () => setText(btn.querySelector('.tb-label'), ctx.name === 'santa' ? L('Planeta Terra', 'Planet Earth') : L('Pai Natal', 'Santa'));
document.addEventListener('langchange', label); setTimeout(label, 0);

const hhmm = h => new Date(eve() + h * 3.6e6).toLocaleTimeString('pt-PT', { timeZone: 'Europe/Lisbon', hour: '2-digit', minute: '2-digit' });
const span = h => { const m = Math.max(1, Math.ceil(h * 60 - 1e-6)); return m >= 1440 ? `${Math.floor(m / 1440)} d ${Math.floor(m % 1440 / 60)} h` : m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };
const sleeps = () => { const d = +new Date(clock()).toLocaleDateString('en-GB', { timeZone: 'Europe/Lisbon', day: 'numeric' }); return 25 - d; };

function makeSanta(ctx) {
  const p0 = lonLat(where(hoursNow()).v);
  const level = makeEarth(ctx, { view: { lon: p0[0], lat: Math.max(-60, Math.min(60, p0[1])), dist: 4.6, zi: 3 } });
  const S = level.S, scene = level.scene, globe = scene.children.find(o => o.isGroup), mat = globe.children[0].material, cloudMat = globe.children[1].material;
  scene.children.forEach(o => { if (o.isGroup && o !== globe) o.visible = false; });   // no gold ring here
  // moonlit night (Santa always flies in the dark): city lights brighter, the land still readable in blue
  mat.fragmentShader = mat.fragmentShader.replace('nt*vec3(1.25,1.1,0.9)', '(nt*vec3(1.9,1.6,1.15)+d*vec3(0.20,0.27,0.46))');
  const sun = new THREE.Vector3(1, 0, 0); mat.uniforms.sunDir.value = sun; cloudMat.uniforms.sunDir.value = sun;

  // the dotted route: gold behind Santa, faint ahead
  const PER = 48, pts = [], chain = [poleV, ...STOPS.map(s => s.v), poleV];
  for (let i = 0; i < chain.length - 1; i++) for (let j = 0; j < PER; j++) pts.push(slerp(chain[i], chain[i + 1], j / PER).clone().multiplyScalar(1.012));
  const dot = glowTex('rgba(255,240,190,1)', 'rgba(255,190,60,0)', 64);
  const pm = (size, opacity) => new THREE.PointsMaterial({ map: dot, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const done = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), pm(0.13, 1));
  const ahead = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), pm(0.07, 0.55));
  const lamps = new THREE.Points(new THREE.BufferGeometry().setFromPoints(STOPS.map(s => s.v.clone().multiplyScalar(1.014))), pm(0.36, 0.95));
  globe.add(done, ahead, lamps);
  const keep = new Set([globe.children[0], globe.children[1], done, ahead, lamps]);   // no country rings or borders here
  // snow in front of the camera
  const N = 150, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - .5) * 3.4; sp[i * 3 + 1] = (Math.random() - .5) * 2; sp[i * 3 + 2] = -1.2 - Math.random() * 1.4; }
  const snow = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 32), size: 0.045, transparent: true, opacity: 0.75, depthWrite: false, depthTest: false }));
  snow.geometry.setAttribute('position', new THREE.BufferAttribute(sp, 3)); snow.frustumCulled = false; scene.add(snow);

  const house = makeHit({ cls: 'pole', html: HOUSE }); delete house.dataset.dwell; house.removeAttribute('data-dwell'); house.removeAttribute('data-ring');
  const santa = makeHit({ cls: 'santa', dwell: 900, html: `<div class="fly"><div class="bob">${SLEIGH}</div></div>` + `<div class="gf">${GIFT}</div>`.repeat(3), onChoose: () => { jingle(); tell(); } });
  const trip = makeHit({ cls: 'trip', dwell: 1200, onChoose: () => { trip0 = trip0 ? 0 : performance.now(); lastKey = ''; free = 0; jingle(); } });
  let trip0 = ctx.Q.get('trip') === '1' ? performance.now() : 0, tripLabel = '', free = 0, lastKey = '', w = where(hoursNow());
  setTimeout(() => ctx.name === 'santa' && jingle(), 900);

  // the whole trip in about 80 s: 2.4 s per flight, 1 s per stop
  const tripHour = () => {
    let t = (performance.now() - trip0) / 1000, h0 = START;
    for (const s of STOPS) { if (t < 2.4) return h0 + (s.a - h0) * t / 2.4; t -= 2.4; if (t < 1) return s.a + (s.b - s.a) * t; t -= 1; h0 = s.b; }
    if (t < 3) return h0 + (END - h0) * t / 3; trip0 = 0; lastKey = ''; return hoursNow();
  };
  const keyOf = w => w.at ? 'at_' + w.at.id : w.to ? 'to_' + w.to.id : w.toPole ? 'home' : w.pole === 'after' ? 'after' : sleeps() >= 1 && sleeps() <= 24 ? 'sleeps_' + sleeps() : 'before';
  function tell() { say(keyOf(w)); }

  const base = level.update; let east = false, px = -1, py = -1, movedAt = 0;
  level.update = (dt, now) => {
    const h = trip0 ? tripHour() : hoursNow(); w = where(h);
    const v = w.v.clone(), [lon, lat] = lonLat(v);
    if (S.drag || Math.abs(S.vYaw) + Math.abs(S.vPitch) > 0.06) free = now;
    if (now - free > 5000 || !free) {   // follow Santa, unless someone has just turned the globe
      const e = 1 - Math.exp(-dt * 2.6); let dy = (yawFor(lon) - S.yaw) % (2 * Math.PI); if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
      S.yaw += dy * e; S.pitch += (Math.max(-1, Math.min(1, lat * Math.PI / 180 - 0.06)) - S.pitch) * e; S.vYaw *= 1 - e; S.vPitch *= 1 - e;
    }
    // the pointer steers the globe only while it moves: a remote lying still must not push Santa out of view
    const P = ctx.pointer; if (Math.hypot(P.x - px, P.y - py) > 6) { px = P.x; py = P.y; movedAt = now; }
    const x = P.x; if (now - movedAt > 1200) P.x = -1; base(dt, now); P.x = x;
    mat.uniforms.dim.value = 1; mat.uniforms.keep.value.set(0, 0); mat.uniforms.glow.value.set(0, 0);
    globe.children.forEach(o => { if (!keep.has(o) && !o.material?.isShaderMaterial) o.visible = false; });
    // the real Sun for this hour (late December: 23.4 S), so night falls where it really falls
    sun.copy(ll((12 - ((h % 24) + 24) % 24) * 15, -23.4)).applyQuaternion(globe.quaternion);
    const n = Math.round((w.leg + w.k) * PER); done.geometry.setDrawRange(0, n); ahead.geometry.setDrawRange(n, pts.length);
    lamps.material.opacity = 0.75 + 0.25 * Math.sin(now / 420);
    for (let i = 0; i < N; i++) { const y = i * 3 + 1; sp[y] -= dt * (0.09 + (i % 7) * 0.012); sp[i * 3] += Math.sin(now / 1500 + i) * dt * 0.02; if (sp[y] < -1.05) sp[y] = 1.05; }
    snow.geometry.attributes.position.needsUpdate = true; snow.position.copy(level.camera.position);

    // Santa and his house, on the globe
    const cam = level.camera.position, face = u => { const g = globe.localToWorld(u.clone()); return g.dot(cam.clone().sub(g)) > 0; };
    const p = project(globe.localToWorld(v.clone().multiplyScalar(1.07)), level.camera), k = Math.max(.8, Math.min(1.35, 3.4 / S.dist));
    if (w.to || w.toPole) { const q = project(globe.localToWorld((w.to ? w.to.v : poleV).clone()), level.camera); if (Math.abs(q.x - p.x) > 12) east = q.x > p.x; }
    santa.classList.toggle('east', east); santa.classList.toggle('drop', !!w.at);
    place(santa, p.x + (east ? 1 : -1) * 118 * k, p.y - (w.pole ? 40 : 90) * k + (w.pole ? 150 : 0), 400 * k, 220 * k, face(v) && !ctx.gliding);
    const hp = project(globe.localToWorld(poleV.clone()), level.camera); place(house, hp.x, hp.y - 60, 240 * k, 186 * k, face(poleV) && (w.pole || w.toPole || hp.y > 330));

    // words
    const key = keyOf(w), T1 = el('.sa-top b'), T2 = el('.sa-top span');
    if (w.at) { setText(T1, L('O Pai Natal chegou!', 'Santa is here!')); setText(T2, T.t(w.at.name)); }
    else if (w.to) { setText(T1, L('O Pai Natal está a voar!', 'Santa is flying!')); setText(T2, L('A seguir: ', 'Next: ') + T.t(w.to.name) + (trip0 ? '' : ` · ${hhmm(w.to.a)}`)); }
    else if (w.toPole) { setText(T1, L('Está a voltar para casa', 'He is flying home')); setText(T2, L('Feliz Natal!', 'Merry Christmas!')); }
    else if (w.pole === 'after') { setText(T1, L('O Pai Natal está a descansar', 'Santa is resting')); setText(T2, L('Feliz Natal!', 'Merry Christmas!')); }
    else { const s = sleeps(); setText(T1, L('O Pai Natal está no Polo Norte', 'Santa is at the North Pole')); setText(T2, L(`Sai daqui a ${span(START - h)}`, `He leaves in ${span(START - h)}`) + (s > 0 ? L(` · ${s === 1 ? 'falta 1 noite' : `faltam ${s} noites`}`, ` · ${s} sleep${s === 1 ? '' : 's'} to go`) : '')); }
    const left = HOME.a - h; setText(el('.sa-home b'), 'Guimarães');
    setText(el('.sa-home i'), left > 0 ? '23:00' : h < HOME.b ? L('Está aqui!', 'Here!') : L('Já passou!', 'Done!'));
    setText(el('.sa-home span'), left > 0 ? (trip0 ? L('Já falta pouco', 'Getting closer') : L('faltam ', 'in ') + span(23 - h)) : h < HOME.b ? L('Chiu… a dormir!', 'Shh… sleep tight!') : L('Procura os presentes', 'Look for presents'));
    const tl = (trip0 ? 'x' : 'p') + T.lang;
    if (tl !== tripLabel) { tripLabel = tl; trip.innerHTML = trip0 ? `<svg viewBox="0 0 48 48"><rect x="12" y="12" width="24" height="24" rx="4" fill="#ffd66e"/></svg>${L('Parar', 'Stop')}` : `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="none" stroke="#ffd66e" stroke-width="4"/><path d="M19 14l15 10-15 10z" fill="#ffd66e"/></svg>${L('Ver a viagem', 'See the trip')}`; }
    place(trip, 176, 400, 250, 240, !ctx.gliding);
    if (key !== lastKey && !ctx.gliding) { lastKey = key; if (trip0) { if (w.at) say('n_' + w.at.id); } else tell(); }
    label();
    return true;
  };
  level.scroll = undefined;
  level.wheel = d => { if (d > 0) S.zi = Math.min(5, S.zi + 1); else if (S.zi > 1) S.zi--; else return 'out'; S.rest = null; };
  level.switchTo = null; level.pick = () => {};
  const drop = level.dispose; level.dispose = () => { hush(); try { speechSynthesis.cancel(); } catch (e) {} drop?.(); setTimeout(label, 0); };
  return level;
}
register('santa', makeSanta);
