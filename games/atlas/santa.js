// Santa mode (December to 6 January): follow Santa around the real globe on Christmas night.
// The route is a fixed timetable in UTC, so the TV only needs its clock: each stop is near 23:00 local time,
// moving west, and Santa is in Guimarães on 24 December at 23:00 (Portugal = UTC in winter).
// Every stop can be opened (pointer, or left/right along the route + Enter): a present falls and its photo opens.
// ?level=santa opens it any day; ?now=2026-12-24T23:00Z fakes the clock (it keeps ticking); ?trip=1 plays the trip
// (?trip=eu from Europe on, ?trip=home just before Guimarães).
// In Guimarães the globe zooms in and Santa lands on a roof (santa-house.js).
import * as THREE from './vendor/three.module.min.js';
import { ctx, register, makeHit, place, project, glowTex, go, Card } from './core.js';
import { makeEarth, ll, yawFor } from './earth.js';
import { COUNTRIES } from './content.js';
import { EUROPE } from './europe-content.js';
import { makeHouse } from './santa-house.js';
import '../../shared/voice.js?v=2';   // T.clip: one press opens the sound of the whole page
import { photo, credit, say as sayPlace, hush as hushPlace } from './places.js';

const T = window.Toybox;

// id, arrive, leave (hours after 24 Dec 00:00 UTC), lon, lat, name, photo card (places.js)
const POLE = [-20, 88];
export const STOPS = [
  ['kiritimati', 8.95, 9.1, -157.4, 1.9, ['Kiritimati', 'Kiritimati']],
  ['auckland', 9.95, 10.15, 174.8, -36.8, ['Auckland, na Nova Zelândia', 'Auckland, New Zealand']],
  ['fiji', 11.0, 11.15, 178.4, -18.1, ['Ilhas Fiji', 'the Fiji Islands']],
  ['sydney', 11.95, 12.2, 151.2, -33.9, ['Sydney, na Austrália', 'Sydney, Australia']],
  ['toquio', 13.9, 14.2, 139.7, 35.7, ['Tóquio, no Japão', 'Tokyo, Japan'], 'tokyo'],
  ['pequim', 14.95, 15.2, 116.4, 39.9, ['Pequim, na China', 'Beijing, China']],
  ['banguecoque', 15.95, 16.15, 100.5, 13.8, ['Banguecoque, na Tailândia', 'Bangkok, Thailand']],
  ['deli', 17.4, 17.65, 77.2, 28.6, ['Nova Deli, na Índia', 'New Delhi, India']],
  ['dubai', 18.9, 19.1, 55.3, 25.2, ['Dubai', 'Dubai']],
  ['nairobi', 19.95, 20.15, 36.8, -1.3, ['Nairobi, no Quénia', 'Nairobi, Kenya']],
  ['cairo', 20.45, 20.6, 31.2, 30.0, ['Cairo, no Egito', 'Cairo, Egypt']],
  // Europe: one stop about every 8 minutes
  ['atenas', 20.80, 20.85, 23.73, 37.98, ['Atenas, na Grécia', 'Athens, Greece'], 'eu-gr'],
  ['varsovia', 20.93, 20.98, 21.01, 52.23, ['Varsóvia, na Polónia', 'Warsaw, Poland'], 'eu-pl'],
  ['helsinquia', 21.05, 21.10, 24.94, 60.17, ['Helsínquia, na Finlândia', 'Helsinki, Finland'], 'eu-fi'],
  ['estocolmo', 21.18, 21.23, 18.07, 59.33, ['Estocolmo, na Suécia', 'Stockholm, Sweden'], 'eu-se'],
  ['copenhaga', 21.31, 21.36, 12.57, 55.68, ['Copenhaga, na Dinamarca', 'Copenhagen, Denmark'], 'eu-dk'],
  ['berlim', 21.43, 21.48, 13.4, 52.52, ['Berlim, na Alemanha', 'Berlin, Germany'], 'eu-de'],
  ['praga', 21.56, 21.61, 14.42, 50.09, ['Praga, na Chéquia', 'Prague, Czechia'], 'eu-cz'],
  ['viena', 21.69, 21.74, 16.37, 48.21, ['Viena, na Áustria', 'Vienna, Austria'], 'eu-at'],
  ['roma', 21.81, 21.86, 12.5, 41.9, ['Roma, em Itália', 'Rome, Italy'], 'eu-it'],
  ['berna', 21.94, 21.99, 7.45, 46.95, ['Berna, na Suíça', 'Bern, Switzerland'], 'eu-ch'],
  ['amesterdao', 22.07, 22.12, 4.9, 52.37, ['Amesterdão, nos Países Baixos', 'Amsterdam, the Netherlands'], 'eu-nl'],
  ['londres', 22.19, 22.24, -0.13, 51.51, ['Londres, em Inglaterra', 'London, England'], 'eu-gb'],
  ['dublin', 22.32, 22.37, -6.26, 53.35, ['Dublin, na Irlanda', 'Dublin, Ireland'], 'eu-ie'],
  ['paris', 22.45, 22.50, 2.35, 48.86, ['Paris, em França', 'Paris, France'], 'eu-fr'],
  ['madrid', 22.57, 22.62, -3.7, 40.42, ['Madrid, em Espanha', 'Madrid, Spain'], 'eu-es'],
  ['lisboa', 22.72, 22.78, -9.1, 38.7, ['Lisboa', 'Lisbon'], 'belem'],
  ['guimaraes', 23, 23 + 1 / 60, -8.29, 41.44, ['Guimarães', 'Guimarães'], 'guimaraes'],
  ['acores', 23.9, 24.1, -25.7, 37.7, ['Açores', 'the Azores']],
  ['rio', 25.9, 26.15, -43.2, -22.9, ['Rio de Janeiro, no Brasil', 'Rio de Janeiro, Brazil']],
  ['novaiorque', 27.9, 28.15, -74.0, 40.7, ['Nova Iorque', 'New York']],
  ['mexico', 28.95, 29.15, -99.1, 19.4, ['Cidade do México', 'Mexico City'], 'bellasartes'],
  ['losangeles', 30.9, 31.1, -118.2, 34.0, ['Los Angeles', 'Los Angeles']],
  ['alasca', 31.95, 32.1, -149.9, 61.2, ['Alasca', 'Alaska']],
  ['havai', 32.95, 33.15, -157.9, 21.3, ['Havai', 'Hawaii']],
].map(([id, a, b, lon, lat, n, card], i) => ({ id, a, b, i, lon, lat, card, v: ll(lon, lat), name: { pt: n[0], en: n[1] } }));
const EU0 = STOPS.findIndex(s => s.id === 'atenas'), EU1 = STOPS.findIndex(s => s.id === 'guimaraes');
// a stop's photo: a country of Europe, or one of the famous places
const cardOf = id => id.startsWith('eu-') ? EUROPE[id.slice(3)] : Object.values(COUNTRIES).flatMap(c => c.landmarks).find(l => l.id === id);
const START = 8.3, END = 34.2, HOME = STOPS.find(s => s.id === 'guimaraes'), poleV = ll(...POLE);

const skew = ctx.Q.get('now') ? Date.parse(ctx.Q.get('now')) - Date.now() : 0;
// "Review from Spain", only until 18:00 on 24 December 2026 (Lisbon = UTC): Santa's own clock goes to 22:34 that night and runs
// ahead, so what plays is what plays at 23:00. [seconds after midnight, how fast], normal speed for the landing and the take-off.
const REVIEW_END = Date.UTC(2026, 11, 24, 18), RUN = [[81253, 60], [82022, 260], [82796, 1], [82822, 12], [82854, 1], [82877, 0]];
let run0 = 0;
function runClock() {
  let t = (performance.now() - run0) / 1000;
  for (let i = 0; i < RUN.length - 1; i++) { const [a, v] = RUN[i], d = (RUN[i + 1][0] - a) / v; if (t < d) return Date.UTC(2026, 11, 24) + (a + t * v) * 1000; t -= d; }
  run0 = 0; return 0;
}
// The rehearsal: on 24 December 2026 he lands early, at 16:50, 17:00 and 17:10; from 17:12 the page is back on the real time.
const early = () => { const n = Date.now(), d = Date.UTC(2026, 11, 24); return skew || n < d + 576e5 || n >= d + 6192e4 ? 0 : d + 828e5 - [606e5, 612e5, 618e5].map(t => d + t).find(t => n < t + 12e4); };
const clock = () => run0 && runClock() || Date.now() + (skew || early());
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
const VOICE = 5;   // one up whenever clips or lines change, or browsers mix old clips with new words for ten minutes
let lines = null, player = null, laughEnd = 0;
const linesReady = fetch('santa-lines.json?v=' + VOICE).then(r => r.json()).then(j => { lines = j; }).catch(() => {});
function hush() { hushPlace(); if (player) { player.pause(); player = null; } }
async function say(key) {
  await linesReady; hush();
  const l = lines?.[key]; if (!l || ctx.name !== 'santa') return;
  if (T.lang !== 'pt') return T.speak(l[1]);
  // recorded voice only: if a clip cannot play, silence is better than the device reading it in another accent
  player = T.clip(`audio/santa/${key}.mp3?v=${VOICE}`); player.play().catch(() => {});
}
// a real laugh (audio/santa/laugh1..5.mp3, see CREDITS.md), another one each time, then a few words
const LAUGHS = [4, 1, 5, 2, 3]; let laughed = 0;
const laughClip = () => T.clip(`audio/santa/laugh${LAUGHS[laughed % LAUGHS.length]}.mp3`);
let nextLaugh = null;
function laugh(then) {
  hush(); try { speechSynthesis.cancel(); } catch (e) {}
  const a = player = nextLaugh || laughClip(); laughed++; nextLaugh = laughClip(); laughEnd = performance.now() + 5000;
  a.onended = () => { if (player === a) { laughEnd = performance.now() + 1500; then(); } };
  a.play().catch(() => { if (player === a) { laughEnd = 0; then(); } });
}
// sleigh bells: "Jingle Bells" (J. Pierpont, 1857, public domain)
function jingle(vol = 1, wait = 0.05) {
  const ac = T._ac; if (!ac || ac.state !== 'running') return;
  const n = [[659, 1], [659, 1], [659, 2], [659, 1], [659, 1], [659, 2], [659, 1], [784, 1], [523, 1.5], [587, .5], [659, 3]];
  let t = ac.currentTime + wait;
  for (const [f, d] of n) {
    for (const [m, g] of [[1, .07], [2.76, .022], [5.4, .01]]) {
      const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f * m; o.connect(a); a.connect(ac.destination);
      a.gain.setValueAtTime(g * vol, t); a.gain.exponentialRampToValueAtTime(0.0004, t + 0.7); o.start(t); o.stop(t + 0.75);
    }
    t += d * 0.2;
  }
}

// a present lands: three rising notes
const chime = () => [784, 988, 1319].forEach((f, i) => setTimeout(() => T.beep(f, 160, 'sine', 0.09), i * 110));

// ---------- drawings ----------
// Santa, sleigh and reindeer: 24 pictures of our own 3D model (tools/santa3d.py), one loop of two gallops
const SHEET = { src: 'assets/santa.webp', w: 720, h: 360, cols: 5, n: 24, fps: 20 }, IDLE = { ...SHEET, src: 'assets/santa-idle.webp', cols: 4, n: 12, fps: 9 };   // IDLE: standing on the roof
const SLEIGH = `<i class="sk"></i><i class="sk"></i><i class="sk"></i><i class="sk"></i><i class="sk"></i><i class="sk"></i><canvas width="${SHEET.w}" height="${SHEET.h}"></canvas>`;
const GIFT = `<svg viewBox="0 0 40 40"><rect x="5" y="14" width="30" height="23" rx="3" fill="#e2323c"/><rect x="3" y="10" width="34" height="9" rx="3" fill="#f0505a"/><path d="M20 10v27" stroke="#ffe08a" stroke-width="6"/><path d="M20 10q-12 0 -9 -7q6 -2 9 7q3 -9 9 -7q3 7 -9 7" fill="#ffe08a"/></svg>`;
const HOUSE = `<svg viewBox="0 0 220 170" aria-hidden="true"><ellipse cx="110" cy="150" rx="106" ry="18" fill="#e9f3ff"/><rect x="50" y="76" width="120" height="72" fill="#a5562c"/><path d="M50 92h120M50 110h120M50 128h120" stroke="#843f1c" stroke-width="4"/><path d="M34 84 L110 22 L186 84 q-10 12 -20 2 q-10 12 -20 1 q-10 12 -20 0 q-10 12 -20 0 q-10 12 -20 0 q-10 12 -20 0 q-10 10 -32 -3z" fill="#fff"/>
  <rect x="140" y="26" width="20" height="30" fill="#843f1c"/><rect x="136" y="20" width="28" height="10" rx="5" fill="#fff"/><rect x="94" y="102" width="32" height="46" rx="14" fill="#c21a26"/><circle cx="119" cy="126" r="3" fill="#ffd34d"/><rect x="62" y="98" width="24" height="24" rx="3" fill="#ffe487"/><rect x="134" y="98" width="24" height="24" rx="3" fill="#ffe487"/><path d="M74 98v24M62 110h24M146 98v24M134 110h24" stroke="#843f1c" stroke-width="3"/>
  <path d="M16 148 l18 -44 18 44z" fill="#2c8a57"/><path d="M182 148 l16 -38 16 38z" fill="#2c8a57"/><circle cx="110" cy="66" r="9" fill="#ffe487"/></svg>`;

const css = document.createElement('style');
css.textContent = `
  #santaUI { position: absolute; inset: 0; z-index: 8; pointer-events: none; display: none; }
  body[data-level="santa"] #santaUI { display: block; }
  #santaUI.home .sa-top { left: 36px; transform: scale(.8); transform-origin: 0 0; } #santaUI.home .sa-home { display: none; } .sa-top { transition: opacity .4s; } #santaUI.home.away .sa-top { opacity: 0; }   /* the sky over the roof stays free */
  body[data-level="santa"] .hit.country, body[data-level="santa"] #playToggle, body[data-level="santa"] #storyToggle, body:not(.xmas) #santaToggle { display: none !important; }
  #santaToggle svg { opacity: 1 !important; }
  .sa-top { position: absolute; left: 50%; top: 32px; transform: translateX(-50%); text-align: center; padding: 18px 46px 20px; border-radius: 44px; background: rgba(10,18,44,.80); border: 3px solid rgba(255,214,110,.75); white-space: nowrap; color: #fff; }
  .sa-top b { display: block; font-size: 50px; line-height: 1.15; font-weight: 800; } .sa-top span { display: block; margin-top: 6px; font-size: 30px; color: #ffe6a3; font-weight: 700; }
  .sa-home { position: absolute; right: 36px; top: 250px; width: 330px; box-sizing: border-box; padding: 22px 24px; border-radius: 34px; background: rgba(170,22,34,.90); border: 3px solid rgba(255,255,255,.55); color: #fff; text-align: center; }
  .sa-home b { display: block; font-size: 38px; } .sa-home i { display: block; font-style: normal; font-size: 52px; white-space: nowrap; font-weight: 800; line-height: 1.15; } .sa-home span { font-size: 27px; font-weight: 700; }
  .hit.santa canvas { position: relative; width: 100%; display: block; } .hit.santa .gf svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .hit.santa .sk { position: absolute; left: 80%; top: 78%; width: 26px; height: 26px; margin: -13px; border-radius: 50%; background: radial-gradient(#fff 12%, rgba(255,214,110,.75) 34%, rgba(255,200,80,0) 70%); animation: saSpark 1.8s linear infinite; }
  .hit.santa .sk:nth-child(2) { animation-delay: -.3s; top: 88%; } .hit.santa .sk:nth-child(3) { animation-delay: -.6s; top: 70%; } .hit.santa .sk:nth-child(4) { animation-delay: -.9s; top: 84%; } .hit.santa .sk:nth-child(5) { animation-delay: -1.2s; top: 92%; } .hit.santa .sk:nth-child(6) { animation-delay: -1.5s; top: 74%; }
  @keyframes saSpark { 0% { opacity: 0; transform: scale(.4); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(190px, 26px) scale(1.15); } }
  .hit.santa .fly { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); } .hit.santa .bob { animation: saBob 2.4s ease-in-out infinite; }
  .hit.santa.east .fly { transform: translateY(-50%) scaleX(-1); }
  .hit.santa .gf { position: absolute; left: 76%; top: 62%; width: 52px; height: 52px; opacity: 0; } :is(.hit.santa.drop, .hit.santa.gifts) .gf { animation: saDrop 2.7s linear infinite; }
  :is(.hit.santa.drop, .hit.santa.gifts) .gf:nth-of-type(3) { animation-delay: .9s; margin-left: 34px; } :is(.hit.santa.drop, .hit.santa.gifts) .gf:nth-of-type(4) { animation-delay: 1.8s; margin-left: -34px; }
  .hit.santa.east .gf { left: 12%; }
  .hit.santa.loop .bob { animation: saLoop 1.5s ease-in-out; }
  .sa-home i { font-variant-numeric: tabular-nums; } .sa-ten { position: absolute; left: 0; right: 0; bottom: 108px; text-align: center; font-size: 230px; line-height: 1; font-weight: 800; color: #ffd66e; text-shadow: 0 8px 0 #7a1420, 0 0 50px rgba(10,18,44,.9); } .sa-ten.pop { animation: saPop .5s ease-out; } @keyframes saPop { 0% { transform: scale(1.5); opacity: .3; } 100% { transform: none; opacity: 1; } }
  .hit.pole svg { width: 100%; height: 100%; transform-origin: 50% 90%; } .hit.pole.tb-hover svg, .hit.pole.tb-focus svg { filter: drop-shadow(0 0 16px rgba(255,226,130,.9)); } .hit.pole.hop svg { animation: saHop .5s ease-in-out 3; }
  .hit.city .cg { position: absolute; left: 50%; top: 50%; width: 92px; height: 92px; margin: -58px 0 0 -46px; filter: drop-shadow(0 0 14px rgba(255,226,130,.9)); animation: saHop .9s ease-in-out infinite; transform-origin: 50% 90%; }
  .hit.city.got .cg { animation: saLand .8s cubic-bezier(.3,.1,.5,1) both; }
  .hit.city .cn { position: absolute; left: 50%; top: 158px; transform: translateX(-50%); padding: 8px 26px 10px; border-radius: 26px; background: rgba(10,18,44,.88); border: 3px solid rgba(255,214,110,.8); color: #fff; font-size: 34px; font-weight: 800; white-space: nowrap; text-align: center; line-height: 1.15; }
  .hit.city.low .cn { top: auto; bottom: 158px; }
  .hit.city .cn i { display: block; font-style: normal; font-size: 26px; color: #ffe6a3; }
  .sa-mute { position: absolute; right: 36px; top: 470px; width: 330px; box-sizing: border-box; padding: 20px 24px; border-radius: 34px; background: rgba(10,18,44,.90); border: 4px solid #ffd66e; color: #fff; text-align: center; font-size: 30px; line-height: 1.25; font-weight: 700; pointer-events: none; z-index: 9; animation: sa-mute 1.6s ease-in-out infinite; } .sa-mute[hidden] { display: none; } .sa-mute svg { display: block; width: 72px; height: 72px; margin: 0 auto 8px; } @keyframes sa-mute { 50% { border-color: rgba(255,214,110,.25); } }
  /* the review from Spain: only the picture, no words and no buttons */
  .sa-film .sa-top, .sa-film .sa-home, .sa-film .sa-mute span, .sa-film .tb-bar, .sa-film #credits { visibility: hidden !important; pointer-events: none; } .sa-film .sa-mute { width: 120px; } .sa-film .sa-mute span { display: none; }
  .hit.trip { border-radius: 34px; background: rgba(10,18,44,.85); border: 4px solid rgba(255,214,110,.8); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; font-size: 32px; font-weight: 800; text-align: center; line-height: 1.1; }
  .hit.trip svg { width: 84px; height: 84px; } .hit.trip.tb-hover { border-color: #ffe14d; background: rgba(40,58,110,.92); }
  @keyframes saBob { 0%,100% { transform: translateY(-9px) rotate(1.5deg); } 50% { transform: translateY(9px) rotate(-2deg); } }
  @keyframes saLoop { 0% { transform: rotate(0) translateY(0); } 50% { transform: translateY(-40px) rotate(180deg) scale(1.12); } 100% { transform: rotate(360deg); } }
  @keyframes saHop { 0%,100% { transform: scale(1,1); } 30% { transform: scale(1.08,.92); } 60% { transform: translateY(-14px) scale(.96,1.06); } }
  @keyframes saLand { 0% { transform: translateY(-330px) rotate(-30deg); } 60% { transform: translateY(0) rotate(0) scale(1.25,.75); } 80% { transform: translateY(-26px); } 100% { transform: none; } }
  @keyframes saDrop { 0% { opacity: 0; transform: translateY(0) scale(1); } 10% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(190px) scale(.35) rotate(50deg); } }`;
document.head.appendChild(css);

const ui = document.createElement('div'); ui.id = 'santaUI';
ui.innerHTML = '<div class="sa-top"><b></b><span></span></div><div class="sa-home"><b></b><i></i><span></span></div><div class="sa-ten"></div>';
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

const hhmm = h => new Date(eve() + h * 3.6e6 - (run0 ? 0 : early())).toLocaleTimeString('pt-PT', { timeZone: 'Europe/Lisbon', hour: '2-digit', minute: '2-digit' });
const count = s => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;   // 5:50:12, 09:41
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
  // a present on every place that already has its own
  const giftTex = new THREE.TextureLoader().load('data:image/svg+xml,' + encodeURIComponent(GIFT.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')));
  giftTex.colorSpace = THREE.SRGBColorSpace;
  const gifts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(STOPS.map(s => s.v.clone().multiplyScalar(1.016))), new THREE.PointsMaterial({ map: giftTex, size: 0.1, transparent: true, depthWrite: false }));
  const given = new Set(); let giftKey = '';
  globe.add(done, ahead, lamps, gifts);
  const keep = new Set([globe.children[0], globe.children[1], done, ahead, lamps, gifts]);   // no country rings or borders here
  // snow in front of the camera
  const N = 150, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - .5) * 3.4; sp[i * 3 + 1] = (Math.random() - .5) * 2; sp[i * 3 + 2] = -1.2 - Math.random() * 1.4; }
  const snow = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 32), size: 0.045, transparent: true, opacity: 0.75, depthWrite: false, depthTest: false }));
  snow.geometry.setAttribute('position', new THREE.BufferAttribute(sp, 3)); snow.frustumCulled = false; scene.add(snow);

  const again = (n, c, ms) => { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); setTimeout(() => n.classList.remove(c), ms); };
  const house = makeHit({ cls: 'pole', dwell: 1100, html: HOUSE, onChoose: () => { again(house, 'hop', 1600); chime(); say('casa'); } });
  // one target for all the stops: it sits on the stop nearest to the pointer (in Europe they are close together)
  const city = makeHit({ cls: 'city', dwell: 1100, html: `<div class="cg">${GIFT}</div><div class="cn"><b></b><i></i></div>`, onChoose: () => visit() });
  let laughs = 0; nextLaugh ||= laughClip();
  const santa = makeHit({ cls: 'santa', dwell: 900, html: `<div class="fly"><div class="bob">${SLEIGH}</div></div>` + `<div class="gf">${GIFT}</div>`.repeat(3),
    onChoose: () => { again(santa, 'loop', 1550); again(santa, 'gifts', 4500); jingle(.3, .5); const n = laughs++ % 3; laugh(() => n === 1 ? tell() : say(n && w.to ? 'renas' : 'natal')); } });
  const film = new Image(), still = new Image(), pen = santa.querySelector('canvas').getContext('2d'); let shown = ''; film.src = SHEET.src;
  const draw = (now, idle) => {   // the next picture of the loop
    const [A, im] = idle && still.naturalWidth ? [IDLE, still] : [SHEET, film], i = Math.floor(now * A.fps / 1000) % A.n, k = A.src + i; if (k === shown || !im.complete || !im.naturalWidth) return; shown = k;
    pen.clearRect(0, 0, A.w, A.h); pen.drawImage(im, i % A.cols * A.w, Math.floor(i / A.cols) * A.h, A.w, A.h, 0, 0, A.w, A.h);
  };
  // the landing in Guimarães: when it began, when he left (ms; 0 = not now)
  const home = makeHouse(ui.parentNode, GIFT, chime); let landT = 0, leaveT = 0;
  const trip = makeHit({ cls: 'trip', dwell: 1200, onChoose: () => { run0 = 0; trip0 = trip0 ? 0 : performance.now(); lastKey = ''; free = 0; zoomed = false; jingle(); } });
  const review = () => { trip0 = 0; free = 0; zoomed = false; lastKey = ''; run0 = performance.now(); };
  const rev = makeHit({ cls: 'trip rev', dwell: 1200, onChoose: review }); let revLabel = '';
  let trip0 = ctx.Q.get('trip') ? performance.now() : 0, tripLabel = '', free = 0, lastKey = '', w = where(hoursNow());
  setTimeout(() => ctx.name === 'santa' && jingle(), 900);

  // the TV blocks sound until someone presses OK once: say so, and ring the bells when it opens
  const mute = Object.assign(document.createElement('div'), { className: 'sa-mute', hidden: true }); ui.append(mute);
  mute.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="#ffd66e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18v12h8l11 9V9l-11 9z" fill="#ffd66e"/><path d="M33 18l10 12M43 18L33 30"/></svg><span></span>';
  const showMute = () => { mute.hidden = T.soundOn(); setText(mute.querySelector('span'), L('Carrega em OK para ligar o som', 'Press OK to turn the sound on')); };
  const onSound = () => { showMute(); if (landT && !leaveT) { if (performance.now() - landT > 7000) laugh(() => say('land')); } else if (!run0) jingle(); };
  document.addEventListener('soundon', onSound);
  const muteTimer = setInterval(showMute, 1000);
  // the whole trip in about 100 s: slower over Europe, where the stops are close together
  const pace = i => i === HOME.i ? [1.7, 15] : i >= EU0 && i <= EU1 ? [1.7, 1.2] : [1.7, 0.8];   // seconds per flight, per stop
  const tripHour = () => {
    let t = (performance.now() - trip0) / 1000, h0 = START;
    for (const s of STOPS) { const [f, r] = pace(s.i); if (t < f) return h0 + (s.a - h0) * t / f; t -= f; if (t < r) return s.a + (s.b - s.a) * t / r; t -= r; h0 = s.b; }
    if (t < 3) return h0 + (END - h0) * t / 3; trip0 = 0; lastKey = ''; return hoursNow();
  };
  const skip = { eu: EU0, home: HOME.i }[ctx.Q.get('trip')] || 0; for (const s of STOPS) if (s.i < skip) trip0 -= 1000 * (pace(s.i)[0] + pace(s.i)[1]);
  const keyOf = w => w.at ? 'at_' + w.at.id : w.to ? 'to_' + w.to.id : w.toPole ? 'home' : w.pole === 'after' ? 'after' : sleeps() >= 1 && sleeps() <= 24 ? 'sleeps_' + sleeps() : 'before';
  function tell() { say(keyOf(w)); }

  // ---------- the stops: choose one, a present falls on it, its photo opens ----------
  let sel = null, keys = false, busy = false, armed = true, from = null, zoomed = false, inEU = null, last = 0;
  function select(s) {
    if (s === sel) return; sel = s; city.classList.remove('got');
    if (s && T.hovered === city) { const nudge = () => dispatchEvent(new PointerEvent('pointermove', { clientX: T.pointer.x, clientY: T.pointer.y, pointerType: 'mouse' })); city.style.pointerEvents = 'none'; nudge(); city.style.pointerEvents = ''; nudge(); }   // the dwell starts again
  }
  // after a photo, a pointer that lies still chooses nothing
  const rearm = () => { armed = false; from = { x: ctx.pointer.x, y: ctx.pointer.y }; if (!keys) select(null); };
  function visit() {
    const s = sel; if (!s || busy || landT || Card.open || ctx.gliding) return;
    busy = true; city.classList.add('got'); hush(); setTimeout(chime, 420);
    setTimeout(() => {
      busy = false; if (ctx.name !== 'santa' || landT) return; given.add(s.i);   // no photo over the landing
     
      const d = s.card && cardOf(s.card); if (!d) { say('n_' + s.id); rearm(); return; }
      Card.show({ title: d.name, kid: d.line, more: credit(s.card), pic: photo(s.card), side: 'left', cls: 'photo', say: () => sayPlace(s.card, `${T.t(d.name)}. ${T.t(d.line)}`), onClose: () => { hush(); rearm(); } });
    }, 950);
  }
  // left/right walk along the route, Enter opens; up/down go to the other buttons
  function onKey(e) {
    if (ctx.name === 'santa' && (run0 || landT && performance.now() - landT < 25000) && T.soundOn() && /^(Arrow|Enter|OK)/.test(e.key)) { e.stopPropagation(); e.preventDefault(); return; }   // nothing to choose in the review or while he lands
    if (ctx.name !== 'santa' || landT || Card.open || ctx.gliding) return;
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], f = document.querySelector('.tb-focus');
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { keys = false; select(null); free = 0; return; }
    if (f && f.offsetParent && !f.closest('#hits')) return;
    if ((e.key === 'Enter' || e.key === 'OK') && keys && sel) { e.stopPropagation(); e.preventDefault(); visit(); return; }
    if (!d || busy) return;
    e.stopPropagation(); e.preventDefault(); f?.classList.remove('tb-focus'); ctx.lastInput = performance.now();
    const at = sel ? sel.i + d : Math.max(0, Math.min(STOPS.length - 1, w.at ? w.at.i : w.leg - (d < 0 ? 1 : 0)));
    if (!STOPS[at]) { T.beep(196, 70, 'sine', 0.06); return; }
    keys = true; from = { x: ctx.pointer.x, y: ctx.pointer.y }; select(STOPS[at]); T.beep(660, 50);
  }
  addEventListener('keydown', onKey, true);

  const base = level.update; let east = false, px = -1, py = -1, movedAt = 0;
  level.update = (dt, now) => {
    if (trip0 && (Card.open || busy || sel)) trip0 += now - last;   // the trip waits while a stop is chosen
    last = now;
    const h = trip0 ? tripHour() : hoursNow(); w = where(h);
    if (HOME.a - h < .4 && h < HOME.b) { home.load(); if (!still.src) still.src = IDLE.src; }
    const atHome = w.at === HOME;
    if (atHome && !landT && !ctx.gliding) { Card.hide(); landT = now; select(null); keys = false; free = 0; }
    if (landT && !leaveT && !atHome) leaveT = now;
    if (landT && leaveT && (now - leaveT > 3400 || leaveT - landT < 2500)) { landT = leaveT = 0; home.hide(santa); S.rest = null; inEU = null; globe.visible = snow.visible = true; }
    ui.classList.toggle('home', !!landT && now - landT > 1500); ui.classList.toggle('away', !!leaveT);
    const v = landT ? HOME.v.clone() : w.v.clone(), aim = keys && sel ? [sel.lon, sel.lat] : null, [lon, lat] = aim || lonLat(v);
    // closer over Europe, further away over the oceans, until someone zooms
    const next = aim ? sel.i : w.at ? w.at.i : w.to ? w.leg - (w.k < .4 ? 1 : 0) : -1, eu = next >= EU0 && next <= EU1;
    if (eu !== inEU) { inEU = eu; zoomed = false; }
    if (landT) S.rest = 1.85 - .55 * Math.min(1, (now - landT) / 2200);   // down towards the town
    else if (!zoomed && S.zi !== (eu ? 6 : 3)) { S.zi = eu ? 6 : 3; S.rest = null; }
    if (S.drag || Math.abs(S.vYaw) + Math.abs(S.vPitch) > 0.06) free = now;
    if (sel && !keys) free = Math.max(free, now - 3500);   // hold still while a stop is being chosen
    if (aim || now - free > 5000 || !free) {   // follow Santa, unless someone has just turned the globe
      const e = 1 - Math.exp(-dt * (eu ? 3.6 : 2.6)); let dy = (yawFor(lon) - S.yaw) % (2 * Math.PI); if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
      S.yaw += dy * e; S.pitch += (Math.max(-1, Math.min(1.1, lat * Math.PI / 180 + (landT ? 0 : eu ? 0.075 : -0.06))) - S.pitch) * e; S.vYaw *= 1 - e; S.vPitch *= 1 - e;
    }
    // the pointer steers the globe only while it moves: a remote lying still must not push Santa out of view
    const P = ctx.pointer; if (Math.hypot(P.x - px, P.y - py) > 6) { px = P.x; py = P.y; movedAt = now; }
    // over Europe the cities are close together: only the screen's edges turn it, or a city would slide away from the pointer
    const x = P.x, inside = (eu || w.pole) && P.x > 110 && P.x < 1810 && P.y > 50; if (sel || landT || Card.open || inside || now - movedAt > 1200) P.x = -1; base(dt, now); P.x = x;
    mat.uniforms.dim.value = 1; mat.uniforms.keep.value.set(0, 0); mat.uniforms.glow.value.set(0, 0);
    globe.children.forEach(o => { if (!keep.has(o) && !o.material?.isShaderMaterial) o.visible = false; });
    // the real Sun for this hour (late December: 23.4 S), so night falls where it really falls
    sun.copy(ll((12 - ((h % 24) + 24) % 24) * 15, -23.4)).applyQuaternion(globe.quaternion);
    const n = Math.round((w.leg + w.k) * PER); done.geometry.setDrawRange(0, n); ahead.geometry.setDrawRange(n, pts.length);
    lamps.material.opacity = 0.75 + 0.25 * Math.sin(now / 420);
    const z = Math.min(1, (S.dist - 1) / 2.4); done.material.size = 0.13 * z; ahead.material.size = (eu ? 0.15 : 0.07) * z; ahead.material.opacity = eu ? 0.8 : 0.55; lamps.material.size = 0.36 * z; gifts.material.size = 0.15 * z;
    const got = STOPS.filter(s => h >= s.a || given.has(s.i)).map(s => s.i), gk = got.join();
    if (gk !== giftKey) { giftKey = gk; gifts.geometry.setIndex(got); } gifts.visible = got.length > 0;
    for (let i = 0; i < N; i++) { const y = i * 3 + 1; sp[y] -= dt * (0.09 + (i % 7) * 0.012); sp[i * 3] += Math.sin(now / 1500 + i) * dt * 0.02; if (sp[y] < -1.05) sp[y] = 1.05; }
    snow.geometry.attributes.position.needsUpdate = true; snow.position.copy(level.camera.position);

    // Santa and his house, on the globe
    const cam = level.camera.position, face = u => { const g = globe.localToWorld(u.clone()); return g.dot(cam.clone().sub(g)) > 0; };
    const p = project(globe.localToWorld(v.clone().multiplyScalar(1.07)), level.camera), k = Math.max(.8, Math.min(1.12, 3.4 / S.dist));
    if (w.to || w.toPole) { const q = project(globe.localToWorld((w.to ? w.to.v : poleV).clone()), level.camera); if (Math.abs(q.x - p.x) > 12) east = q.x > p.x; }
    santa.classList.toggle('east', east); santa.classList.toggle('drop', !!w.at && !landT);
    draw(now, santa.classList.contains('landed'));
    if (landT && now - landT > 1500) { east = false; santa.classList.remove('east'); globe.visible = snow.visible = !home.frame((now - landT) / 1000, leaveT ? (now - leaveT) / 1000 : -1, santa, () => laugh(() => say('land')), !ctx.gliding && !Card.open); }
    else place(santa, p.x + (east ? 1 : -1) * 130 * k, p.y - (w.pole ? 40 : 110) * k + (w.pole ? 172 : 0), 540 * k, 270 * k, face(v) && !ctx.gliding && !Card.open);
    const hp = project(globe.localToWorld(poleV.clone()), level.camera); place(house, hp.x, hp.y - 60, 240 * k, 186 * k, !landT && !Card.open && face(poleV) && !ctx.gliding && (w.pole || w.toPole || hp.y > 330));

    // the stop nearest to the pointer, while the pointer is moving about
    if (!armed && Math.hypot(P.x - from.x, P.y - from.y) > 40) armed = true;
    if (keys && Math.hypot(P.x - from.x, P.y - from.y) > 40) { keys = false; armed = true; select(null); }
    if (!keys && !busy) {
      let best = null, bd = 95;
      if (armed && !landT && !Card.open && P.x >= 0 && now - movedAt < 3000 && (!T.hovered || T.hovered === city)) for (const s of STOPS) {
        if (!face(s.v)) continue; const q = project(globe.localToWorld(s.v.clone()), level.camera), d = Math.hypot(q.x - P.x, q.y - P.y) - (s === sel ? 14 : 0); if (d < bd) { bd = d; best = s; }
      }
      select(best);
    }
    const sp2 = sel && project(globe.localToWorld(sel.v.clone()), level.camera);
    place(city, sp2 ? sp2.x : 0, sp2 ? sp2.y : 0, 220, 220, !!sel && !run0 && !Card.open && !ctx.gliding && face(sel.v));
    city.classList.toggle('low', !!sp2 && sp2.y > 800);   // near the bottom buttons the name goes above
    if (sel) { setText(city.querySelector('b'), T.t(sel.name)); setText(city.querySelector('.cn i'), h >= sel.a ? L('Já tem presentes!', 'Has its presents!') : L('O Pai Natal chega às ', 'Santa comes at ') + hhmm(sel.a)); }

    // words
    document.body.classList.toggle('sa-film', !!run0);
    const town = s => T.t(s.name).split(',')[0], key = keyOf(w), T1 = el('.sa-top b'), T2 = el('.sa-top span');
    if (w.at) { setText(T1, L('O Pai Natal chegou!', 'Santa is here!')); setText(T2, T.t(w.at.name) + (w.at === HOME ? L(' · Chiu… a dormir!', ' · Shh… sleep tight!') : '')); }
    else if (w.to) { setText(T1, `${w.leg ? town(STOPS[w.leg - 1]) : L('Polo Norte', 'North Pole')} → ${town(w.to)}`); setText(T2, trip0 ? L('O Pai Natal está a voar!', 'Santa is flying!') : L('O Pai Natal chega às ', 'Santa comes at ') + hhmm(w.to.a)); }
    else if (w.toPole) { setText(T1, `${town(STOPS[STOPS.length - 1])} → ${L('Polo Norte', 'North Pole')}`); setText(T2, L('Está a voltar para casa. Feliz Natal!', 'He is flying home. Merry Christmas!')); }
    else if (w.pole === 'after') { setText(T1, L('O Pai Natal está a descansar', 'Santa is resting')); setText(T2, L('Feliz Natal!', 'Merry Christmas!')); }
    else { const s = sleeps(); setText(T1, L('O Pai Natal está no Polo Norte', 'Santa is at the North Pole')); setText(T2, L(`Sai daqui a ${span(START - h)}`, `He leaves in ${span(START - h)}`) + (s > 0 ? L(` · ${s === 1 ? 'falta 1 noite' : `faltam ${s} noites`}`, ` · ${s} sleep${s === 1 ? '' : 's'} to go`) : '')); }
    const left = HOME.a - h, secs = Math.ceil(left * 3600 - .001), tick = !trip0 && secs > 0 && secs < 86400;
    const ten = el('.sa-ten'), n10 = tick && !run0 && secs <= 10 && !Card.open ? String(secs) : '';   // the last ten seconds, big
    if (ten.textContent !== n10) { ten.textContent = n10; if (n10) again(ten, 'pop', 900); }
    setText(el('.sa-home b'), 'Guimarães');
    setText(el('.sa-home i'), left > 0 ? (tick ? count(secs) : hhmm(23)) : h < HOME.b ? L('Está aqui!', 'Here!') : L('Já passou!', 'Done!'));
    setText(el('.sa-home span'), left > 0 ? (trip0 ? L('Já falta pouco', 'Getting closer') : tick ? L('chega às ', 'comes at ') + hhmm(23) : L('faltam ', 'in ') + span(23 - h)) : h < HOME.b ? L('Chiu… a dormir!', 'Shh… sleep tight!') : L('Procura os presentes', 'Look for presents'));
    const tl = (trip0 ? 'x' : 'p') + T.lang;
    if (tl !== tripLabel) { tripLabel = tl; trip.innerHTML = trip0 ? `<svg viewBox="0 0 48 48"><rect x="12" y="12" width="24" height="24" rx="4" fill="#ffd66e"/></svg>${L('Parar', 'Stop')}` : `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="none" stroke="#ffd66e" stroke-width="4"/><path d="M19 14l15 10-15 10z" fill="#ffd66e"/></svg>${L('Ver a viagem', 'See the trip')}`; }
    place(trip, 176, 400, 250, 240, !run0 && !ctx.gliding && !Card.open);
    if (T.lang !== revLabel) { revLabel = T.lang; rev.innerHTML = `<svg viewBox="0 0 48 48"><path d="M4 24L24 7l20 17M10 21v20h28V21" fill="none" stroke="#ffd66e" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M20 25l10 6-10 6z" fill="#ffd66e"/></svg>${L('Rever desde Espanha', 'Review from Spain')}`; }
    place(rev, 176, 670, 250, 240, !ctx.gliding && !Card.open && !trip0 && clock() < REVIEW_END);
    if (key !== lastKey && !ctx.gliding && !Card.open && !busy && (w.at === HOME || now > laughEnd)) { lastKey = key; if (w.at === HOME) hush(); else if (trip0) { if (w.at) say('n_' + w.at.id); } else tell(); }
    label();
    return true;
  };
  level.scroll = undefined;
  level.wheel = d => { if (Card.open || landT || run0) return null; zoomed = true; if (d > 0) S.zi = Math.min(6, S.zi + 1); else if (S.zi > 1) S.zi--; else return 'out'; S.rest = null; };
  level.switchTo = null; level.pick = () => {};
  const drop = level.dispose; level.dispose = () => { run0 = 0; clearInterval(muteTimer); mute.remove(); document.removeEventListener('soundon', onSound); document.body.classList.remove('sa-film'); removeEventListener('keydown', onKey, true); hush(); home.hide(santa); landT = leaveT = 0; ui.classList.remove('home'); globe.visible = snow.visible = true; try { speechSynthesis.cancel(); } catch (e) {} drop?.(); setTimeout(label, 0); };
  return level;
}
register('santa', makeSanta);
