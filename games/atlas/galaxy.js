// Atlas cosmic journey level (Big Bang -> Cosmic Web -> Galaxy Cluster -> Milky Way -> Solar System):
// Scroll-scrubbed 100-frame 1920x1080 Blender Cycles cinema sequence on a 2D canvas (60 fps on LG TV Mali-G52,
// works forward & reverse with sub-frame cross-blend and silky inertia). Draws a 2D starfield fallback if frames fail.
import { ctx, register, makeHit, place, deeper } from './core.js';

const T = ctx.T;
const COUNT = 100;
const LAST = COUNT - 1;
const FRAME_URL = i => `assets/cosmos/f${String(i).padStart(3, '0')}.webp`;

// Five cosmic epochs matched frame-by-frame to f000..f099 (100 samples of render frames 1..160)
const EPOCHS = [
  { max: 17, name: { pt: 'Big Bang', en: 'Big Bang' } },
  { max: 36, name: { pt: 'Teia Cósmica', en: 'Cosmic Web' } },
  { max: 50, name: { pt: 'Enxame de Galáxias', en: 'Galaxy Cluster' } },
  { max: 84, name: { pt: 'Via Láctea', en: 'Milky Way' } },
  { max: 99, name: { pt: 'Sistema Solar', en: 'Solar System' } },
];
const WORDS = {
  here: { pt: 'Estamos aqui!', en: 'We are here!' },
  hint: { pt: 'Roda para viajar', en: 'Scroll to travel' },
};

// Shared frame cache across level transitions so returning from Solar System is instant
const cache = new Array(COUNT).fill(null);
const loaded = new Uint8Array(COUNT);
let loadStarted = false;

function startPreload(priorityIndex = 0) {
  if (loadStarted) return;
  loadStarted = true;
  // Build prioritized queue: current frame -> every 4th keyframe -> all remaining frames
  const order = [];
  const seen = new Set();
  const push = i => { if (i >= 0 && i < COUNT && !seen.has(i)) { seen.add(i); order.push(i); } };
  push(priorityIndex);
  for (let i = 0; i < COUNT; i += 4) push(i);
  push(LAST);
  for (let i = 0; i < COUNT; i++) push(i);

  let cursor = 0, active = 0;
  const MAX_CONC = 6;
  function pump() {
    while (active < MAX_CONC && cursor < order.length) {
      const idx = order[cursor++];
      active++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { cache[idx] = img; loaded[idx] = 1; active--; pump(); };
      img.onerror = () => { loaded[idx] = 2; active--; pump(); };
      img.src = FRAME_URL(idx);
    }
  }
  pump();
}

function nearestLoaded(idx) {
  const c = Math.max(0, Math.min(LAST, Math.round(idx)));
  if (loaded[c] === 1) return cache[c];
  for (let d = 1; d < COUNT; d++) {
    if (c - d >= 0 && loaded[c - d] === 1) return cache[c - d];
    if (c + d <= LAST && loaded[c + d] === 1) return cache[c + d];
  }
  return null;
}

function epochIndex(pos) {
  for (let i = 0; i < EPOCHS.length; i++) if (pos <= EPOCHS[i].max) return i;
  return EPOCHS.length - 1;
}

function makeGalaxy(ctx, opts) {
  const canvas = document.getElementById('cosmos');
  const g2d = canvas.getContext('2d', { alpha: false });
  const epochEl = document.getElementById('epoch');
  const epNameEl = epochEl.querySelector('.ep-name');
  const epHintEl = epochEl.querySelector('.ep-hint');
  const epDots = [...epochEl.querySelectorAll('.ep-dots i')];

  canvas.classList.add('on');
  epochEl.classList.add('on');

  // Optional ?frame=N for testing or jumping directly to an epoch
  const qFrame = ctx.Q.has('frame') ? Math.max(0, Math.min(LAST, Number(ctx.Q.get('frame')) || 0)) : null;
  const startPos = qFrame !== null ? qFrame : (opts.from === -1 ? LAST - 3 : 0);
  startPreload(Math.round(startPos));

  const S = {
    pos: startPos,
    target: qFrame !== null ? qFrame : (opts.from === -1 ? LAST - 8 : 0),
    tiltX: 0,
    tiltY: 0,
    lastEpoch: -1,
    lastDrawnPos: -999,
    lastDrawnTx: -999,
    lastDrawnTy: -999,
    overScroll: 0,
    fly: null,
  };

  // "We are here!" dwell target shown during the Milky Way & Solar approach (frames 65..99)
  const hit = makeHit({
    cls: 'here',
    dwell: 1300,
    html: `<span class="here-ring"></span><span class="tag"><b></b></span>`,
    onChoose: () => { T.beep(988, 120); deeper(); },
  });

  function updateLabels() {
    hit.querySelector('b').textContent = T.t(WORDS.here);
    epHintEl.textContent = T.t(WORDS.hint);
    const ei = epochIndex(S.pos);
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
    const i0 = Math.max(0, Math.min(LAST, Math.floor(pos)));
    const i1 = Math.min(LAST, i0 + 1);
    const frac = pos - i0;
    const img0 = loaded[i0] === 1 ? cache[i0] : nearestLoaded(i0);
    if (!img0) return loaded[0] === 2 ? drawFallback() : false;

    // Subtle pointer parallax with 3% overscan so edges stay full-bleed
    const scale = 1.03;
    const w = 1920 * scale, h = 1080 * scale;
    const ox = (1920 - w) / 2 - tx * 24;
    const oy = (1080 - h) / 2 - ty * 14;

    g2d.globalAlpha = 1;
    g2d.drawImage(img0, ox, oy, w, h);
    if (frac > 0.02 && i1 !== i0 && loaded[i1] === 1) {
      g2d.globalAlpha = frac;
      g2d.drawImage(cache[i1], ox, oy, w, h);
      g2d.globalAlpha = 1;
    }
    return true;
  }

  const level = {
    scene: null,
    camera: null,
    S,
    scroll(dy) {
      if (S.fly) return null;
      // Normalize mouse wheel clicks (~100px) and trackpad gestures into silky frame steps
      const step = Math.sign(dy) * Math.min(8, Math.max(1.2, Math.abs(dy) / 22));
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
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        if (S.target >= LAST - 0.1) deeper();
        else S.target = Math.min(LAST, S.target + 5);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        S.target = Math.max(0, S.target - 5);
      } else if (e.key === 'Enter' && S.pos >= 65) {
        deeper();
      }
    },
    update(dt, now) {
      if (S.fly) S.fly(now);
      else S.pos += (S.target - S.pos) * (1 - Math.exp(-dt * 9));

      const p = ctx.pointer;
      const tx = p.x >= 0 ? (p.x / 1920 - 0.5) : 0;
      const ty = p.y >= 0 ? (p.y / 1080 - 0.5) : 0;
      S.tiltX += (tx - S.tiltX) * Math.min(1, dt * 3);
      S.tiltY += (ty - S.tiltY) * Math.min(1, dt * 3);

      const ei = epochIndex(S.pos);
      if (ei !== S.lastEpoch) {
        epNameEl.textContent = T.t(EPOCHS[ei].name);
        epDots.forEach((d, i) => d.classList.toggle('on', i === ei));
        S.lastEpoch = ei;
      }

      // Show "We are here!" dwell target during Milky Way & Orion/Sun dive (frames 65..99)
      const showHere = !S.fly && S.pos >= 65;
      if (showHere) {
        // Interpolate target position from Orion Spur on the Milky Way (~1190, 520) to centered Sun (960, 540)
        const k = Math.max(0, Math.min(1, (S.pos - 72) / 22));
        const hx = 1180 + (960 - 1180) * k;
        const hy = 510 + (540 - 510) * k;
        place(hit, hx, hy, 250, 250, true);
      } else {
        place(hit, 0, 0, 0, 0, false);
      }

      const moved = Math.abs(S.pos - S.lastDrawnPos) > 0.005 ||
        Math.abs(S.tiltX - S.lastDrawnTx) > 0.002 ||
        Math.abs(S.tiltY - S.lastDrawnTy) > 0.002 ||
        loaded[Math.round(S.pos)] === 1 && S.lastDrawnPos < 0;

      if (moved || S.lastDrawnPos < 0) {
        if (drawFrame(S.pos, S.tiltX, S.tiltY)) {
          S.lastDrawnPos = S.pos;
          S.lastDrawnTx = S.tiltX;
          S.lastDrawnTy = S.tiltY;
        }
      }

      return !!(S.fly || Math.abs(S.pos - S.target) > 0.02 || Math.abs(S.tiltX - tx) + Math.abs(S.tiltY - ty) > 0.004 || loaded[Math.round(S.pos)] !== 1);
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
    },
  };

  window.atlasGalaxy = level;
  return level;
}

register('galaxy', makeGalaxy);
