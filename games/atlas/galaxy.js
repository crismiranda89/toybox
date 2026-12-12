// Atlas cosmic journey level — multi-storyline scroll-scrubbed 1920x1080 Blender Cycles sequence on a 2D canvas:
// Shared cosmic opening (f000..f194: Big Bang -> Cosmic Web -> Galaxy Cluster -> Milky Way -> Sun -> Mercury -> Venus)
// branches at frame 195 into two storylines:
//   'world': f195..f209 -> pixel-matched Earth -> seamless dissolve into interactive WebGL earth.js (countries & family photos)
//   'dino':  d000..d059 -> glowing Comet -> blazing Meteor -> Chicxulub Impact -> Cretaceous Valley -> seamless dissolve into dino.js
import { ctx, register, deeper, setPlaying } from './core.js';

const T = ctx.T;
const BRANCH = 195;        // shared frames: 0..194 (Big Bang -> Sun -> Solar System lineup)
const WORLD_COUNT = 250;   // f000..f249 (90 silky Sun -> All 8 Planets -> direct Earth dive!)
const DINO_TAIL = 60;      // d000..d059
const DINO_COUNT = BRANCH + DINO_TAIL; // 255

const COSMOS_VER = 12;
const DINO_VER = 1;
const COSMOS_URL = i => `assets/cosmos/f${String(i).padStart(3, '0')}.webp?v=${COSMOS_VER}`;
const DINO_URL = i => `assets/dino/d${String(i).padStart(3, '0')}.webp?v=${DINO_VER}`;

// #1215 Full version: the same journey with up to 7 in-between frames per frame (8x), from assets/cosmos-full/
// (tools/atlas-full-render.sh; kept on the Mac, not on GitHub Pages). Used when that folder is there and the device is
// strong; ?quality=full forces it, ?quality=tv turns it off. Positions stay in the old frame units (0..249).
const FULL_D = 8;
const FULL_URL = j => {
  const i = Math.floor(j / FULL_D), k = (j % FULL_D) * (16 / FULL_D);
  return `assets/cosmos-full/f${String(i).padStart(3, '0')}${k ? '_' + String(k).padStart(2, '0') : ''}.webp?v=${COSMOS_VER}`;
};
async function wantFull() {
  const q = new URLSearchParams(location.search).get('quality');
  if (q === 'tv') return false;
  if (q !== 'full' && (navigator.deviceMemory || 8) < 4) return false;   // the LG TV reports 2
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
  dino: [
    ...SHARED_EPOCHS,
    { max: 210, name: { pt: 'Cometa', en: 'The Comet' } },
    { max: 226, name: { pt: 'Meteoro', en: 'Meteor Entry' } },
    { max: 239, name: { pt: 'Impacto', en: 'The Impact' } },
    { max: 254, name: { pt: 'Dinossauros', en: 'Dinosaurs' } },
  ],
};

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
  dino:   { count: DINO_TAIL, step: 1, cache: new Array(DINO_TAIL).fill(null),   loaded: new Uint8Array(DINO_TAIL),   started: false, url: DINO_URL },
};

function preloadPool(pool, priorityIndex = 0) {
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

  let cursor = 0, active = 0;
  const MAX_CONC = 6;
  function pump() {
    while (active < MAX_CONC && cursor < order.length) {
      const idx = order[cursor++];
      active++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { pool.cache[idx] = img; pool.loaded[idx] = 1; active--; pump(); };
      img.onerror = () => { pool.loaded[idx] = 2; active--; pump(); };
      img.src = pool.url(idx);
    }
  }
  pump();
}

function getFrameSlot(story, pos) {   // pos in old frame units (a multiple of 1/D)
  if (story === 'dino' && pos >= BRANCH) {
    return { pool: pools.dino, i: Math.min(DINO_TAIL - 1, Math.round(pos) - BRANCH) };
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
  const COUNT = story === 'dino' ? DINO_COUNT : WORLD_COUNT;
  const LAST = COUNT - 1;
  const EPOCHS = EPOCHS_BY_STORY[story];

  const canvas = document.getElementById('cosmos');
  const g2d = canvas.getContext('2d', { alpha: false });
  const epochEl = document.getElementById('epoch');
  const scaleNoteEl = document.getElementById('scaleNote');
  const orbitPopEl = document.getElementById('orbitPop');
  const epNameEl = epochEl.querySelector('.ep-name');
  const epHintEl = epochEl.querySelector('.ep-hint');
  const epDotsWrap = epochEl.querySelector('.ep-dots');
  epDotsWrap.innerHTML = EPOCHS.map(() => '<i></i>').join('');
  const epDots = [...epDotsWrap.querySelectorAll('i')];

  canvas.classList.add('on');
  epochEl.classList.add('on');

  // Support explicit opts.frame (from #storyToggle), ?frame=N URL param, or returning from Earth/Dino (from === -1)
  const optFrame = typeof opts.frame === 'number' ? Math.max(0, Math.min(LAST, opts.frame)) : null;
  const qFrame = optFrame === null && ctx.Q.has('frame') ? Math.max(0, Math.min(LAST, Number(ctx.Q.get('frame')) || 0)) : null;
  const initial = optFrame !== null ? optFrame : (qFrame !== null ? qFrame : (opts.from === -1 ? LAST - 3 : 0));

  if (story === 'dino') {
    preloadPool(pools.dino, Math.max(0, Math.round(initial - BRANCH)));
    preloadPool(pools.cosmos, Math.round(Math.min(BRANCH - 1, initial) * D));
  } else {
    preloadPool(pools.cosmos, Math.round(initial * D));
  }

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
  };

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

    // Subtle gray pointer callouts locked to exact Blender-projected planet pixels of this exact frame
    if (planetTracks && idx >= 160 && (story === 'world' ? idx <= 246 : idx < BRANCH)) {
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
        S.overScroll += Math.abs(dy);
        if (S.overScroll >= 60) { S.overScroll = 0; return 'in'; }
        return null;
      }
      S.overScroll = 0;
      S.target = Math.max(0, Math.min(LAST, S.target + step));
      return null;
    },
    wheel(dir) {
      return this.scroll(dir * 100);
    },
    key(e) {
      if (S.fly) return;
      if (ctx.playing && (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft')) setPlaying(false);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        if (S.target >= LAST - 0.1) deeper();
        else S.target = Math.min(LAST, S.target + 6);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        S.target = Math.max(0, S.target - 6);
      } else if (e.key === 'Enter' && S.pos >= 105) {
        deeper();
      }
    },
    update(dt, now) {
      if (S.fly) S.fly(now);
      else if (ctx.playing) {
        // Fluid cinema-paced autoplay (18 fps; smooth 15 fps through Sun -> All 8 Planets -> Earth dive)
        const rate = S.pos >= 158 ? 15.0 : 18.0;
        S.target = Math.min(LAST, S.target + dt * rate);
        S.pos += (S.target - S.pos) * (1 - Math.exp(-dt * 12.0));
        if (S.pos >= LAST - 0.15) {
          setPlaying(false);
          deeper({ autoplay: true });
        }
      } else {
        S.pos += (S.target - S.pos) * (1 - Math.exp(-dt * 7.5));
      }

      const p = ctx.pointer;
      const tx = p.x >= 0 ? (p.x / 1920 - 0.5) : 0;
      const ty = p.y >= 0 ? (p.y / 1080 - 0.5) : 0;
      S.tiltX += (tx - S.tiltX) * Math.min(1, dt * 3);
      S.tiltY += (ty - S.tiltY) * Math.min(1, dt * 3);

      updateScaleNote(S.pos);

      const ei = epochIndex(EPOCHS, S.pos);
      if (ei !== S.lastEpoch) {
        epNameEl.textContent = T.t(EPOCHS[ei].name);
        epDots.forEach((d, i) => d.classList.toggle('on', i === ei));
        S.lastEpoch = ei;
      }

      const curLoaded = !!getLoadedImg(story, snap(S.pos));
      const moved = Math.abs(S.pos - S.lastDrawnPos) > 0.005 ||
        Math.abs(S.tiltX - S.lastDrawnTx) > 0.002 ||
        Math.abs(S.tiltY - S.lastDrawnTy) > 0.002 ||
        (curLoaded && S.lastDrawnPos < 0);

      if (moved || S.lastDrawnPos < 0) {
        if (drawFrame(S.pos, S.tiltX, S.tiltY)) {
          S.lastDrawnPos = S.pos;
          S.lastDrawnTx = S.tiltX;
          S.lastDrawnTy = S.tiltY;
        }
      }

      return !!(S.fly || ctx.playing || Math.abs(S.pos - S.target) > 0.02 || Math.abs(S.tiltX - tx) + Math.abs(S.tiltY - ty) > 0.004 || !curLoaded);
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
    },
  };

  window.atlasGalaxy = level;
  return level;
}

register('galaxy', makeGalaxy);
