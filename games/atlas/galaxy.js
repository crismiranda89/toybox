// Atlas cosmic journey level — scroll-scrubbed 1920x1080 Blender frames on a 2D canvas, two storylines:
// Shared opening f000..f249: Big Bang -> Cosmic Web -> Galaxy Cluster -> Milky Way -> Sun -> all 8 planets -> Earth.
//   'world': at f249 -> seamless dissolve into interactive WebGL earth.js (countries & family photos)
//   'dino' (#1215, frames from the dino session, 20 fps): glide from Atlas's Earth back to 66 million years ago
//     (dino-hit h000..h038), pause: "What if the asteroid..." Hits / Misses.
//     Hits:   impact h039..h274 -> continents drift to today (dino-drift r000..r122) -> earth.js
//     Misses: the asteroid grazes the sky and flies off (dino-miss m000..m235) -> the same drift to today -> earth.js
//     Both end on the family photos, Raptors first (the dinosaur valley, dino.js, has its own button on the choice screen)
import { ctx, register, deeper, setPlaying, go } from './core.js';

const T = ctx.T;
const WORLD_COUNT = 250;   // f000..f249 (90 silky Sun -> All 8 Planets -> direct Earth dive!)
const BRANCH = WORLD_COUNT;                 // the dino story goes on after the last shared frame
const HIT_N = 275, MISS_N = 236, DRIFT_N = 123, GLIDE = 39;
const CHOICE = BRANCH + GLIDE - 1;          // 288: last glide frame, the Hits / Misses pause
const DINO_LAST = { none: CHOICE, hit: BRANCH + HIT_N + DRIFT_N - 1, miss: CHOICE + MISS_N + DRIFT_N };   // 288 / 647 / 647
const MISS_DRIFT = CHOICE + 1 + MISS_N;   // 525: first drift frame after Misses
const IMPACT = BRANCH + 186;                // h186: the asteroid hits

const COSMOS_VER = 13;
const DINO_VER = 2;
// #1215 two versions of the same frames, chosen by the TV / HiRes button (or ?quality=tv|hires), remembered on this
// device ('atlasMode'). Auto: TV browsers and devices with < 4 GB get TV, the rest HiRes.
// TV (LG webOS: ~77 ms to decode a 1080p frame, the browser gives up past ~50 decoded frames): 1280x720 copies
//   (assets/<set>-720/, tools/atlas-tv-frames.sh) drawn at 1920x1080, only a window of frames around the camera kept,
//   and a title card at each chapter while the next frames load.
// HiRes: 1920x1080 frames, all kept in memory; a set listed in assets/4k.json uses its 3840x2160 frames instead
//   (assets/<set>-4k/, tools/atlas-4k-render.sh) on a 4K canvas, streamed like the TV (a 4K frame is 33 MB decoded).
function pickMode() {
  const q = (new URLSearchParams(location.search).get('quality') || '').toLowerCase();
  const m = q === 'tv' ? 'tv' : (q === 'hires' || q === 'full') ? 'hires' : '';
  if (m) { try { localStorage.setItem('atlasMode', m); } catch {} return m; }
  let saved = null; try { saved = localStorage.getItem('atlasMode'); } catch {}
  if (saved === 'tv' || saved === 'hires') return saved;
  const tvish = /Web0S|webOS|SmartTV|SMART-TV|Tizen|BRAVIA|HbbTV/i.test(navigator.userAgent) || (navigator.deviceMemory || 8) < 4;
  return tvish ? 'tv' : 'hires';
}
const MODE = pickMode();
const READY_4K = MODE === 'hires' ? await fetch('assets/4k.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : { sets: [] }).then(j => new Set(j.sets || [])).catch(() => new Set()) : new Set();
const HI4K = READY_4K.size > 0;
const TV = MODE === 'tv' || HI4K;   // stream a window of frames (see above)
export const QUALITY = MODE;
document.body.dataset.quality = MODE;
const SET = name => `assets/${name}${MODE === 'tv' ? '-720' : READY_4K.has(name) ? '-4k' : ''}`;
const WIN_BACK = 10, WIN_AHEAD = 34;   // at most ~45 frames held (the LG failed past ~50 decoded 1080p frames)
const COSMOS_URL = i => `${SET('cosmos')}/f${String(i).padStart(3, '0')}.webp?v=${COSMOS_VER}`;
const DINO_URL = (set, l) => i => `${SET(set)}/${l}${String(i).padStart(3, '0')}.webp?v=${DINO_VER}`;

// #1215 Full version: the same journey with up to 7 in-between frames per frame (8x), from assets/cosmos-full/
// (tools/atlas-full-render.sh; kept on the Mac, not on GitHub Pages). Used when that folder is there and the device is
// strong and ?dense=1 asks for it; ?quality=tv turns it off. Positions stay in the old frame units (0..249).
const FULL_D = 8;
const FULL_URL = j => {
  const i = Math.floor(j / FULL_D), k = (j % FULL_D) * (16 / FULL_D);
  return `assets/cosmos-full/f${String(i).padStart(3, '0')}${k ? '_' + String(k).padStart(2, '0') : ''}.webp?v=${COSMOS_VER}`;
};
async function wantFull() {   // only on request (?dense=1): cosmos-full/ lives on the Mac, not on the website
  if (TV || new URLSearchParams(location.search).get('dense') !== '1') return false;
  try { return (await fetch(`assets/cosmos-full/planet_tracks.json?v=${COSMOS_VER}`, { cache: 'no-store' })).ok; } catch { return false; }
}
const FULL = await wantFull();
const D = FULL ? FULL_D : 1;
const snap = p => Math.round(p * D) / D;   // nearest picture we have, in old frame units

const PLANET_LABELS = {
  mercury: { pt: 'Mercúrio', en: 'Mercury', dir: -1, len: 52 },
  venus:   { pt: 'Vénus',    en: 'Venus',   dir:  1, len: 52 },
  earth:   { pt: 'Terra',    en: 'Earth',   dir: -1, len: 92 },
  mars:    { pt: 'Marte',    en: 'Mars',    dir:  1, len: 92 },
  jupiter: { pt: 'Júpiter',  en: 'Jupiter', dir: -1, len: 58 },
  saturn:  { pt: 'Saturno',  en: 'Saturn',  dir:  1, len: 62 },
  uranus:  { pt: 'Urano',    en: 'Uranus',  dir: -1, len: 56 },
  neptune: { pt: 'Neptuno',  en: 'Neptune', dir:  1, len: 56 },
};
let planetTracks = null;
fetch(`assets/${FULL ? 'cosmos-full' : 'cosmos'}/planet_tracks.json?v=${COSMOS_VER}`)
  .then(r => (r.ok ? r.json() : null))
  .then(d => { planetTracks = d; if (window.atlasGalaxy?.S) window.atlasGalaxy.S.lastDrawnPos = -999; })
  .catch(() => {});

const SHARED_EPOCHS = [
  { max: 54, name: { pt: 'Big Bang', en: 'Big Bang' } },
  { max: 84, name: { pt: 'Teia Cósmica', en: 'Cosmic Web' } },
  { max: 104, name: { pt: 'Enxame de Galáxias', en: 'Galaxy Cluster' } },
  { max: 139, name: { pt: 'Via Láctea', en: 'Milky Way' } },
  { max: 172, name: { pt: 'Sol', en: 'The Sun' } },
  { max: 194, name: { pt: 'Sistema Solar', en: 'Solar System' } },
];

const EPOCHS_BY_STORY = {
  world: [
    ...SHARED_EPOCHS,
    { max: 205, name: { pt: 'Sistema Solar', en: 'Solar System' } },
    { max: 249, name: { pt: 'Terra', en: 'Earth' } },
  ],
};
const DINO_HEAD = [
  ...SHARED_EPOCHS,
  { max: 249, name: { pt: 'Terra', en: 'Earth' } },
  { max: CHOICE, name: { pt: 'O asteroide', en: 'The asteroid' } },
];
const DINO_EPOCHS = {
  none: DINO_HEAD,
  hit: [...DINO_HEAD,
    { max: IMPACT, name: { pt: 'Impacto', en: 'Impact' } },
    { max: BRANCH + HIT_N - 1, name: { pt: 'Depois do impacto', en: 'After the impact' } },
    { max: BRANCH + HIT_N + 77, name: { pt: 'Os continentes', en: 'Moving continents' } },
    { max: BRANCH + HIT_N + 89, name: { pt: 'Idade do Gelo', en: 'Ice Age' } },
    { max: DINO_LAST.hit, name: { pt: 'Hoje', en: 'Today' } }],
  miss: [...DINO_HEAD,
    { max: MISS_DRIFT - 1, name: { pt: 'Por um triz', en: 'A near miss' } },
    { max: MISS_DRIFT + 77, name: { pt: 'Os continentes', en: 'Moving continents' } },
    { max: MISS_DRIFT + 89, name: { pt: 'Idade do Gelo', en: 'Ice Age' } },
    { max: DINO_LAST.miss, name: { pt: 'Hoje', en: 'Today' } }],
};

// time pill + captions for the dino story (frame data: the dino session's hd-drift-v3/ages.txt)
const DRIFT_STEPS = [   // [first drift frame (1-based), years ago, caption]
  [1, 66e6, 'move'], [11, 55e6, 'hot'], [21, 45e6, 'keep'], [27, 35e6, 'antarctica'], [37, 25e6, 'keep'], [43, 15e6, 'keep'],
  [49, 5e6, 'keep'], [55, 2.6e6, 'iceBegin'], [63, 1.5e6, 'iceCome'], [71, 8e5, 'iceCome'], [79, 2e4, 'lastIce'], [91, 0, 'today'],
];
const CAPTIONS = {
  back: { pt: 'Recuamos 66 milhões de anos no tempo', en: 'We travel 66 million years back in time' },
  rock: { pt: 'Vem aí uma rocha gigante do espaço', en: 'A giant space rock is coming' },
  entry: { pt: 'Entra na atmosfera a arder', en: 'It burns through the sky' },
  impact: { pt: 'Impacto! Acaba o tempo dos dinossauros', en: 'Impact! The age of the dinosaurs ends' },
  after: { pt: 'Depois do impacto, a Terra continua', en: 'After the impact, Earth goes on' },
  missed: { pt: 'Falhou! Os dinossauros continuam', en: 'It misses! The dinosaurs live on' },
  move: { pt: 'Os continentes mexem-se devagar', en: 'The continents slowly move' },
  hot: { pt: 'A Terra mais quente: sem gelo', en: 'The hottest Earth: no ice anywhere' },
  keep: { pt: 'Os continentes continuam a mexer-se', en: 'The continents keep moving' },
  antarctica: { pt: 'A Antártida congela', en: 'Antarctica freezes' },
  iceBegin: { pt: 'Começam as Idades do Gelo', en: 'The Ice Ages begin' },
  iceCome: { pt: 'O gelo vem e vai', en: 'Ice comes and goes' },
  lastIce: { pt: 'A última Idade do Gelo: gelo no norte', en: 'The last Ice Age: ice covers the north' },
  today: { pt: 'De volta à Terra de hoje', en: "Back to today's Earth" },
};
function yearsWords(y) {
  if (y <= 0) return { pt: 'Hoje', en: 'Today' };
  if (y >= 1e6) {
    const m = y / 1e6, n = m >= 10 ? String(Math.round(m)) : m.toFixed(1).replace(/\.0$/, '');
    return { pt: `Há ${n.replace('.', ',')} milhões de anos`, en: `${n} million years ago` };
  }
  const k = Math.round(y / 1000) * 1000;
  return { pt: `Há ${k.toLocaleString('pt-PT')} anos`, en: `${k.toLocaleString('en')} years ago` };
}
function driftYears(f) {   // f: 0-based drift frame; the years run smoothly over the 5 frames before each step
  let i = 0; while (i + 1 < DRIFT_STEPS.length && DRIFT_STEPS[i + 1][0] - 1 <= f) i++;
  const nx = DRIFT_STEPS[i + 1];
  if (nx && nx[0] - 1 - f <= 5) { const k = 1 - (nx[0] - 1 - f) / 6; return { y: DRIFT_STEPS[i][1] + (nx[1] - DRIFT_STEPS[i][1]) * k, cap: DRIFT_STEPS[i][2] }; }
  return { y: DRIFT_STEPS[i][1], cap: DRIFT_STEPS[i][2] };
}
function dinoWords(pos) {   // -> { time, cap } word pairs (null = hidden)
  const k = Math.round(pos) - BRANCH;
  if (k < 0) return { time: null, cap: null };
  if (k < GLIDE - 1) return { time: k < 12 ? null : yearsWords(66e6), cap: CAPTIONS.back };
  if (k === GLIDE - 1) return { time: yearsWords(66e6), cap: null };   // the Hits / Misses pause
  if (ctx.dinoBranch === 'miss') {
    const j = k - GLIDE;   // miss frame; after the last one, the drift
    if (j < MISS_N) return { time: yearsWords(66e6), cap: k < 120 ? CAPTIONS.rock : k < 186 ? CAPTIONS.entry : CAPTIONS.missed };
    const d = driftYears(j - MISS_N);
    return { time: yearsWords(d.y), cap: CAPTIONS[d.cap] };
  }
  if (k < HIT_N) return { time: yearsWords(66e6), cap: k < 117 ? CAPTIONS.rock : k < 186 ? CAPTIONS.entry : k < 247 ? CAPTIONS.impact : CAPTIONS.after };
  const d = driftYears(k - HIT_N);
  return { time: yearsWords(d.y), cap: CAPTIONS[d.cap] };
}

const WORDS = {
  hint: { pt: 'Roda para viajar', en: 'Scroll to travel' },
  scaleFar: {
    pt: 'Para ver o Sol e os planetas de perto, vamos aproximar e juntar os planetas',
    en: 'To see the Sun and planets up close, let’s zoom in and bring them closer',
  },
  scalePull: pct => ({
    pt: `Tamanhos reais (Sol 109× a Terra) · A aproximar planetas: ${pct}%`,
    en: `True sizes (Sun 109× Earth) · Bringing planets closer: ${pct}%`,
  }),
  scaleReady: {
    pt: 'Tamanhos reais (Sol 109× a Terra) · Distâncias: 1% — Roda para ir para a Terra',
    en: 'True sizes (Sun 109× Earth) · Distances: 1% — Scroll to dive into Earth',
  },
  orbitPop: {
    pt: 'Ver Planetas em Órbita',
    en: 'Explore Orbiting Planets',
  },
};

// Shared frame pools across level transitions so returning from Solar/Earth/Dino is instant
const pools = {
  cosmos: { count: (WORLD_COUNT - 1) * D + 1, step: D, cache: new Array((WORLD_COUNT - 1) * D + 1).fill(null), loaded: new Uint8Array((WORLD_COUNT - 1) * D + 1), started: false, url: FULL ? FULL_URL : COSMOS_URL },
  hit:    newPool(HIT_N, DINO_URL('dino-hit', 'h')),
  miss:   newPool(MISS_N, DINO_URL('dino-miss', 'm')),
  drift:  newPool(DRIFT_N, DINO_URL('dino-drift', 'r')),
};
function newPool(count, url) { return { count, step: 1, cache: new Array(count).fill(null), loaded: new Uint8Array(count), started: false, url }; }

// TV: keep only the frames near the camera (ahead first, in the direction of travel), across pools; drop the rest
function windowStory(story, last, c, dir = 1) {
  const back = dir < 0 ? WIN_AHEAD : WIN_BACK, ahead = dir < 0 ? WIN_BACK : WIN_AHEAD;
  const want = new Map(Object.values(pools).map(p => [p, []]));
  for (let d = 0; d <= Math.max(back, ahead); d++) {
    for (const p of [d <= ahead ? c + dir * d : -1, d && d <= back ? c - dir * d : -1]) {
      if (p < 0 || p > last) continue;
      const { pool, i } = getFrameSlot(story, p);
      want.get(pool).push(i);
    }
  }
  for (const [pool, keep] of want) {
    const lo = keep.length ? Math.min(...keep) - 4 : 1e9, hi = keep.length ? Math.max(...keep) + 4 : -1;
    for (let i = 0; i < pool.count; i++) {
      if ((i < lo || i > hi) && pool.loaded[i] === 1) { drop(pool.cache[i]); pool.cache[i] = null; pool.loaded[i] = 0; }
    }
    pool.lo = lo; pool.hi = hi; pool.started = true;
    pool.order = keep.filter(i => pool.loaded[i] === 0);
    pumpPool(pool, 3);
  }
}
const drop = img => { img.onload = img.onerror = null; img.src = ''; };   // no error event for a frame we let go
function pumpPool(pool, maxConc) {
  while ((pool.active || 0) < maxConc && pool.order.length) {
    const idx = pool.order.shift();
    if (pool.loaded[idx] !== 0) continue;
    pool.loaded[idx] = 3; pool.active = (pool.active || 0) + 1;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      pool.active--;
      if (TV && (idx < pool.lo || idx > pool.hi)) { drop(img); pool.loaded[idx] = 0; }
      else { pool.cache[idx] = img; pool.loaded[idx] = 1; }
      pumpPool(pool, maxConc);
    };
    img.onerror = () => { pool.loaded[idx] = 2; pool.active--; pumpPool(pool, maxConc); };
    img.src = pool.url(idx);
  }
}

window.atlasFrames = () => Object.fromEntries(Object.entries(pools).map(([k, p]) => [k, p.loaded.reduce((n, v) => n + (v === 1), 0)]));   // test hook: frames held

function preloadPool(pool, priorityIndex = 0) {
  if (TV) return;   // the TV loads a window from the level (windowStory)
  if (pool.started) return;
  pool.started = true;
  const order = [];
  const seen = new Set();
  const push = i => { if (i >= 0 && i < pool.count && !seen.has(i)) { seen.add(i); order.push(i); } };
  push(priorityIndex);
  // coarse to fine: every 4th old frame, the last, all old frames, then the in-betweens level by level (2x, 4x, 8x)
  for (let i = 0; i < pool.count; i += 4 * pool.step) push(i);
  push(pool.count - 1);
  for (let st = pool.step; st >= 1; st /= 2) for (let i = 0; i < pool.count; i += st) push(i);

  pool.order = order;
  pumpPool(pool, 6);
}

function getFrameSlot(story, pos) {   // pos in old frame units (a multiple of 1/D)
  if (story === 'dino' && pos > BRANCH - 0.5) {
    const k = Math.round(pos) - BRANCH;
    if (ctx.dinoBranch === 'miss' && k >= GLIDE) {
      const j = k - GLIDE;
      return j < MISS_N ? { pool: pools.miss, i: j } : { pool: pools.drift, i: Math.min(DRIFT_N - 1, j - MISS_N) };
    }
    if (k < HIT_N) return { pool: pools.hit, i: k };
    return { pool: pools.drift, i: Math.min(DRIFT_N - 1, k - HIT_N) };
  }
  return { pool: pools.cosmos, i: Math.max(0, Math.min(pools.cosmos.count - 1, Math.round(pos * D))) };
}

function getLoadedImg(story, idx) {
  const { pool, i } = getFrameSlot(story, idx);
  return pool.loaded[i] === 1 ? pool.cache[i] : null;
}

function nearestLoaded(story, pos) {
  const { pool, i: c } = getFrameSlot(story, pos);
  for (let d = 1; d < pool.count; d++) {
    if (c - d >= 0 && pool.loaded[c - d] === 1) return pool.cache[c - d];
    if (c + d < pool.count && pool.loaded[c + d] === 1) return pool.cache[c + d];
  }
  return null;
}

function epochIndex(epochs, pos) {
  for (let i = 0; i < epochs.length; i++) if (pos <= epochs[i].max) return i;
  return epochs.length - 1;
}

function makeGalaxy(ctx, opts) {
  const story = ctx.story === 'dino' ? 'dino' : 'world';
  const lastFor = () => story === 'dino' ? DINO_LAST[ctx.dinoBranch || 'none'] : WORLD_COUNT - 1;
  let LAST = lastFor();
  let EPOCHS = story === 'dino' ? DINO_EPOCHS[ctx.dinoBranch || 'none'] : EPOCHS_BY_STORY.world;
  const timeEl = document.getElementById('timePill');
  const capEl = document.getElementById('storyCap');
  const choiceEl = document.getElementById('dinoChoice');

  const canvas = document.getElementById('cosmos');
  if (HI4K) { canvas.width = 3840; canvas.height = 2160; }   // 4K backing; the CSS size stays 1920x1080
  const g2d = canvas.getContext('2d', { alpha: false });
  if (HI4K) { g2d.setTransform(2, 0, 0, 2, 0, 0); g2d.imageSmoothingQuality = 'high'; }   // draw code keeps 1920x1080 units
  const epochEl = document.getElementById('epoch');
  const scaleNoteEl = document.getElementById('scaleNote');
  const orbitPopEl = document.getElementById('orbitPop');
  const chapterEl = document.getElementById('chapterCard');
  const epNameEl = epochEl.querySelector('.ep-name');
  const epHintEl = epochEl.querySelector('.ep-hint');
  const epDotsWrap = epochEl.querySelector('.ep-dots');
  let epDots = [];
  const setDots = () => { epDotsWrap.innerHTML = EPOCHS.map(() => '<i></i>').join(''); epDots = [...epDotsWrap.querySelectorAll('i')]; };
  setDots();

  canvas.classList.add('on');
  epochEl.classList.add('on');

  // Support explicit opts.frame (from #storyToggle), ?frame=N URL param, or returning from Earth/Dino (from === -1)
  const optFrame = typeof opts.frame === 'number' ? Math.max(0, Math.min(LAST, opts.frame)) : null;
  const qFrame = optFrame === null && ctx.Q.has('frame') ? Math.max(0, Math.min(LAST, Number(ctx.Q.get('frame')) || 0)) : null;
  const initial = optFrame !== null ? optFrame : (qFrame !== null ? qFrame : (opts.from === -1 ? LAST - 3 : 0));

  // the computer loads whole pools (the story's pools after the cosmos); the TV only a window around the camera
  const preloadStory = () => {
    if (TV) return windowStory(story, LAST, Math.round(S.pos), 1);
    const c = getFrameSlot(story, S.pos);
    preloadPool(pools.cosmos, c.pool === pools.cosmos ? c.i : pools.cosmos.count - 1);
    if (story !== 'dino') return;
    preloadPool(pools.hit, c.pool === pools.hit ? c.i : 0);
    if (ctx.dinoBranch === 'hit') preloadPool(pools.drift, c.pool === pools.drift ? c.i : 0);
    if (ctx.dinoBranch === 'miss') { preloadPool(pools.miss, c.pool === pools.miss ? c.i : 0); preloadPool(pools.drift, c.pool === pools.drift ? c.i : 0); }
  };

  const S = {
    story,
    pos: initial,
    target: optFrame !== null ? optFrame : (qFrame !== null ? qFrame : (opts.from === -1 ? LAST - 8 : 0)),
    tiltX: 0,
    tiltY: 0,
    lastEpoch: -1,
    lastDrawnPos: -999,
    lastDrawnTx: -999,
    lastDrawnTy: -999,
    overScroll: 0,
    fly: null,
    winC: -1, winDir: 0, cardUntil: 0,
  };
  preloadStory();
  // Hits / Misses: chosen at the pause (CHOICE); scrolling back before it lets the kid choose again
  function setBranch(b) {
    if ((ctx.dinoBranch || null) === b) return;
    ctx.dinoBranch = b;
    LAST = lastFor();
    EPOCHS = DINO_EPOCHS[b || 'none'];
    setDots(); S.lastEpoch = -1; S.lastDrawnPos = -999; S.winC = -1;
    preloadStory();
  }
  function choose(b) {
    if (story !== 'dino' || S.fly) return;
    setBranch(b);
    S.target = Math.min(LAST, CHOICE + 10);
  }
  function updateStoryWords(pos) {
    if (story !== 'dino') return;
    if (ctx.dinoBranch && pos < CHOICE - 0.5 && S.target < CHOICE) setBranch(null);
    const w = dinoWords(pos);
    timeEl.textContent = w.time ? T.t(w.time) : ''; timeEl.classList.toggle('on', !!w.time);
    capEl.textContent = w.cap ? T.t(w.cap) : ''; capEl.classList.toggle('on', !!w.cap);
    choiceEl.classList.toggle('on', !ctx.dinoBranch && pos >= CHOICE - 0.6 && !S.fly);
  }
  // TV: how far the camera may go from p toward goal without reaching a frame that is not loaded yet
  function reach(p, goal) {
    const dir = goal >= p ? 1 : -1;
    let r = Math.round(p);
    while ((Math.round(goal) - r) * dir > 0 && getLoadedImg(story, r + dir)) r += dir;
    return (goal - r) * dir > 0 ? r : goal;
  }

  function updateScaleNote(pos) {
    if (!scaleNoteEl) return;
    // t=167..185 maps to frames ~169..196 in earth90 (160 + (t - 160.8) / (59.2 / 89))
    const inRange = pos >= 165 && pos <= 212 && (story === 'world' || pos < BRANCH);
    scaleNoteEl.classList.toggle('on', inRange);
    if (inRange) {
      if (pos < 171) {
        scaleNoteEl.textContent = T.t(WORDS.scaleFar);
      } else if (pos < 196) {
        const k = (pos - 171) / (196 - 171);
        const pct = Math.max(1, Math.round(100 * Math.pow(1 - k, 1.8)));
        scaleNoteEl.textContent = T.t(WORDS.scalePull(pct));
      } else {
        scaleNoteEl.textContent = T.t(WORDS.scaleReady);
      }
    }
    if (orbitPopEl) {
      // Pop up "Explore Orbiting Planets" right when all 8 planets lock into place (f194..214)!
      const showPop = pos >= 194 && pos <= 214 && (story === 'world' || pos < BRANCH);
      orbitPopEl.classList.toggle('on', showPop);
    }
  }

  function updateLabels() {
    epHintEl.textContent = T.t(WORDS.hint);
    if (orbitPopEl) orbitPopEl.querySelector('span').textContent = T.t(WORDS.orbitPop);
    updateScaleNote(S.pos);
    updateStoryWords(S.pos);
    const ei = epochIndex(EPOCHS, S.pos);
    epNameEl.textContent = T.t(EPOCHS[ei].name);
    epDots.forEach((d, i) => d.classList.toggle('on', i === ei));
    S.lastEpoch = ei;
  }
  updateLabels();
  document.addEventListener('langchange', updateLabels);

  function drawFallback() {
    g2d.fillStyle = '#000';
    g2d.fillRect(0, 0, 1920, 1080);
    let s = 777;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 600; i++) {
      const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.7) * 420;
      const x = 960 + Math.cos(a + r * 0.012) * r * 1.4, y = 540 + Math.sin(a + r * 0.012) * r * 0.7;
      g2d.fillStyle = `rgba(210,225,255,${(0.25 + rnd() * 0.75).toFixed(2)})`;
      g2d.fillRect(x, y, 2, 2);
    }
    return true;
  }

  function drawFrame(pos, tx, ty) {
    // Snap cleanly to whole rendered frames (ZERO alpha cross-fade ghosting / double-exposure on OLED TV!)
    const idx = Math.max(0, Math.min(LAST, snap(pos)));
    const img0 = getLoadedImg(story, idx) || nearestLoaded(story, idx);
    if (!img0) return pools.cosmos.loaded[0] === 2 ? drawFallback() : false;

    // Exact 1:1 native 1920x1080 pixel draw (zero 1.03x bilinear stretch blur on 65" OLED TVs!)
    const scale = 1, ox = 0, oy = 0;

    g2d.globalAlpha = 1;
    g2d.drawImage(img0, 0, 0, 1920, 1080);
    // #1215 a 0.3 s crossfade where the cosmos frames hand over to the dino frames (f249 <-> h000): two renders
    const pool = getLoadedImg(story, idx) ? getFrameSlot(story, idx).pool : S.prevPool;
    if (S.prevImg && pool !== S.prevPool && (pool === pools.cosmos || S.prevPool === pools.cosmos || (pool === pools.drift && S.prevPool === pools.miss) || (pool === pools.miss && S.prevPool === pools.drift))) S.fade = { img: S.prevImg, t0: performance.now(), ms: S.prevPool === pools.cosmos || pool === pools.cosmos ? 300 : 700 };
    if (S.fade) {
      const k = (performance.now() - S.fade.t0) / S.fade.ms;
      if (k < 1) { g2d.globalAlpha = 1 - k * k * (3 - 2 * k); g2d.drawImage(S.fade.img, 0, 0, 1920, 1080); g2d.globalAlpha = 1; }
      else S.fade = null;
    }
    S.prevImg = img0; S.prevPool = pool;

    // Subtle gray pointer callouts locked to exact Blender-projected planet pixels of this exact frame
    if (planetTracks && idx >= 160 && idx <= 246) {
      const t0 = planetTracks[String(idx)];
      if (t0) {
        g2d.save();
        g2d.font = '700 20px "Toybox Round", "Nunito", system-ui, sans-serif';
        g2d.textBaseline = 'middle';
        for (const [key, meta] of Object.entries(PLANET_LABELS)) {
          const a = t0[key];
          if (!a) continue;
          const sx = ox + a[0] * scale;
          const sy = oy + a[1] * scale;
          const sr = a[2] * scale;
          if (sx < 38 || sx > 1882 || sy < 45 || sy > 960 || sr > 185) continue;
          const edgeA = Math.min(1, (sx - 38) / 70, (1882 - sx) / 70);
          const sizeA = sr > 125 ? Math.max(0, (185 - sr) / 60) : 1;
          const alpha = Math.max(0, Math.min(1, edgeA * sizeA));
          if (alpha < 0.03) continue;

          const ringR = Math.max(8, sr + 6);
          const dir = meta.dir; // -1 = above, +1 = below
          const len = meta.len || 52;
          const flipX = sx > 1650 ? -1 : 1;
          const x1 = sx + flipX * ringR * 0.55;
          const y1 = sy + dir * ringR * 0.83;
          const x2 = sx + flipX * (ringR + 18);
          const y2 = sy + dir * (ringR + len);
          const x3 = x2 + flipX * 16;

          g2d.strokeStyle = `rgba(188, 196, 212, ${(0.58 * alpha).toFixed(3)})`;
          g2d.lineWidth = 1.5;
          g2d.beginPath();
          g2d.arc(sx, sy, ringR, 0, Math.PI * 2);
          g2d.stroke();

          g2d.beginPath();
          g2d.moveTo(x1, y1);
          g2d.lineTo(x2, y2);
          g2d.lineTo(x3, y2);
          g2d.stroke();

          g2d.textAlign = flipX < 0 ? 'right' : 'left';
          g2d.fillStyle = `rgba(210, 216, 228, ${(0.88 * alpha).toFixed(3)})`;
          g2d.fillText(T.t(meta), x3 + flipX * 8, y2);
        }
        g2d.restore();
      }
    }
    return true;
  }

  const level = {
    scene: null,
    camera: null,
    S,
    startAutoplay() {
      if (S.pos >= LAST - 1.5) { S.pos = 0; S.target = 0; }
      S.overScroll = 0;
    },
    scroll(dy) {
      if (S.fly) return null;
      if (ctx.playing) setPlaying(false);
      const scale = S.target < 55 ? 28 : 22;
      const step = Math.sign(dy) * Math.min(6.5, Math.max(1.0, Math.abs(dy) / scale));
      if (step > 0 && S.target >= LAST - 0.1) {
        if (S.pos < LAST - 1.5) return null;   // still travelling (TV: a chapter card or frames loading)
        if (story === 'dino' && !ctx.dinoBranch) return null;   // Hits / Misses first
        S.overScroll += Math.abs(dy);
        if (S.overScroll >= 60) { S.overScroll = 0; return 'in'; }
        return null;
      }
      S.overScroll = 0;
      S.target = Math.max(0, Math.min(LAST, S.target + step));
      if (TV) S.target = Math.max(S.pos - 12, Math.min(S.pos + 12, S.target));   // the camera may lag (card, loading): don't run far ahead
      return null;
    },
    wheel(dir) {
      return this.scroll(dir * 100);
    },
    key(e) {
      if (S.fly) return;
      if (ctx.playing && (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft')) setPlaying(false);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        if (S.target >= LAST - 0.1) { if (story !== 'dino' || ctx.dinoBranch) deeper(); }
        else S.target = Math.min(LAST, S.target + 6);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        S.target = Math.max(0, S.target - 6);
      } else if (e.key === 'Enter' && story === 'dino' && !ctx.dinoBranch && S.pos >= CHOICE - 0.6) {
        choose('hit');
      } else if (e.key === 'Enter' && S.pos >= 105 && !(story === 'dino' && S.pos < LAST - 1.5)) {
        deeper();
      }
    },
    update(dt, now) {
      if (TV && !S.fly) {
        const dir = S.target > S.pos + 0.01 ? 1 : S.target < S.pos - 0.01 ? -1 : (S.winDir || 1);
        const c = Math.round(S.pos);
        if (c !== S.winC || dir !== S.winDir) { S.winC = c; S.winDir = dir; windowStory(story, LAST, c, dir); }
      }
      const hold = TV && now < S.cardUntil;
      if (hold) { /* chapter title card: the next frames load while it shows */ }
      else if (S.fly) S.fly(now);
      else if (ctx.playing) {
        // Fluid cinema-paced autoplay (18 fps; smooth 15 fps through Sun -> All 8 Planets -> Earth dive)
        const rate = S.pos >= BRANCH ? 20.0 : S.pos >= 158 ? 15.0 : 18.0;   // the dino frames are 20 per story second
        S.target = Math.min(LAST, S.target + dt * rate);
        if (TV) S.target = Math.min(S.target, reach(S.pos, S.target) + 1);
        S.pos += ((TV ? reach(S.pos, S.target) : S.target) - S.pos) * (1 - Math.exp(-dt * 12.0));
        if (S.pos >= LAST - 0.15) {
          setPlaying(false);
          if (story !== 'dino' || ctx.dinoBranch) deeper({ autoplay: true });
        }
      } else {
        S.pos += ((TV ? reach(S.pos, S.target) : S.target) - S.pos) * (1 - Math.exp(-dt * 7.5));
      }

      const p = ctx.pointer;
      const tx = p.x >= 0 ? (p.x / 1920 - 0.5) : 0;
      const ty = p.y >= 0 ? (p.y / 1080 - 0.5) : 0;
      S.tiltX += (tx - S.tiltX) * Math.min(1, dt * 3);
      S.tiltY += (ty - S.tiltY) * Math.min(1, dt * 3);

      updateScaleNote(S.pos);
      updateStoryWords(S.pos);

      const ei = epochIndex(EPOCHS, S.pos);
      if (ei !== S.lastEpoch) {
        if (TV && chapterEl && S.lastEpoch >= 0 && !S.fly) {
          chapterEl.textContent = T.t(EPOCHS[ei].name);
          chapterEl.classList.add('on');
          S.cardUntil = now + 1300;
          clearTimeout(S.cardTimer); S.cardTimer = setTimeout(() => chapterEl.classList.remove('on'), 1300);
        }
        epNameEl.textContent = T.t(EPOCHS[ei].name);
        epDots.forEach((d, i) => d.classList.toggle('on', i === ei));
        S.lastEpoch = ei;
      }

      const curLoaded = !!getLoadedImg(story, snap(S.pos));
      const moved = Math.abs(S.pos - S.lastDrawnPos) > 0.005 ||
        Math.abs(S.tiltX - S.lastDrawnTx) > 0.002 ||
        Math.abs(S.tiltY - S.lastDrawnTy) > 0.002 ||
        (curLoaded && S.lastDrawnPos < 0) || !!S.fade;

      if (moved || S.lastDrawnPos < 0) {
        if (drawFrame(S.pos, S.tiltX, S.tiltY)) {
          S.lastDrawnPos = S.pos;
          S.lastDrawnTx = S.tiltX;
          S.lastDrawnTy = S.tiltY;
        }
      }

      return !!(hold || S.fade || S.fly || ctx.playing || Math.abs(S.pos - S.target) > 0.02 || Math.abs(S.tiltX - tx) + Math.abs(S.tiltY - ty) > 0.004 || !curLoaded);
    },
    leave() {
      const p0 = S.pos, t0 = performance.now();
      S.fly = now => {
        const k = Math.min(1, (now - t0) / 520);
        S.pos = p0 + (LAST - p0) * k * k;
      };
    },
    qualityChanged() {},
    dispose() {
      document.removeEventListener('langchange', updateLabels);
      canvas.classList.remove('on');
      epochEl.classList.remove('on');
      scaleNoteEl?.classList.remove('on');
      orbitPopEl?.classList.remove('on');
      chapterEl?.classList.remove('on');
      timeEl.classList.remove('on'); capEl.classList.remove('on'); choiceEl.classList.remove('on');
    },
    choose,
  };

  window.atlasGalaxy = level;
  return level;
}

register('galaxy', makeGalaxy);

// #1215 quality button: TV <-> HiRes, remembered on this device
const qualityToggle = document.getElementById('qualityToggle');
qualityToggle?.addEventListener('choose', () => {
  const next = MODE === 'tv' ? 'hires' : 'tv';
  try { localStorage.setItem('atlasMode', next); } catch {}
  const q = new URLSearchParams(location.search); q.set('quality', next);
  location.search = q.toString();
});

// #1215 Hits / Misses buttons (shown at the pause after the glide back to 66 million years ago)
// the dinosaur valley (dino.js) is no longer the end of Misses; the kid can still visit it from the choice screen
document.getElementById('dinoValley')?.addEventListener('choose', () => { T.beep?.(640, 90); go('dino'); });
for (const [id, b] of [['dinoHit', 'hit'], ['dinoMiss', 'miss']]) {
  document.getElementById(id)?.addEventListener('choose', () => { T.beep?.(b === 'hit' ? 520 : 760, 90); window.atlasGalaxy?.choose?.(b); });
}
