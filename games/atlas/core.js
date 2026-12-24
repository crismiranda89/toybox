// Atlas core (spec .claude/specs/atlas.md §3-4): one WebGL renderer, one level at a time (others disposed),
// the wheel ladder, glides between levels, DOM hit boxes that follow 3D things, cards, quality step, ?probe=1.
import * as THREE from './vendor/three.module.min.js';

const T = window.Toybox;
const Q = new URLSearchParams(location.search);
const ORDER = ['galaxy', 'earth', 'country'];   // main continuous scroll path: Big Bang -> Earth -> Country ('solar' is an optional glass toggle!)
try { localStorage.removeItem('atlas.q'); } catch (e) {}   // it used to keep the lower quality for ever

export const ctx = {
  THREE, T, Q, renderer: null, level: null, name: '', quality: 1, gl: true,
  story: Q.get('story') === 'dino' ? 'dino' : 'world',
  playing: Q.get('autoplay') === '1',
  pointer: { x: -1, y: -1, down: false },
  lastInput: performance.now(), gliding: false,
};
document.body.dataset.story = ctx.story;
document.body.dataset.playing = ctx.playing ? '1' : '0';
export function setStory(s) {
  ctx.story = s === 'dino' ? 'dino' : 'world';
  document.body.dataset.story = ctx.story;
}
export function setPlaying(on) {
  ctx.playing = !!on;
  document.body.dataset.playing = ctx.playing ? '1' : '0';
}
const LEVELS = {};
export function register(name, factory) { LEVELS[name] = factory; }

// ---------- textures (sRGB for three's own materials; raw for our shaders, which output sRGB values directly) ----------
const loader = new THREE.TextureLoader();
export function tex(file, srgb = true) {
  const t = loader.load('assets/' + file);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = ctx.quality < 1 ? 2 : 8;
  return t;
}
export function glowTex(inner, outer, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner); g.addColorStop(0.35, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function stars(n = 1500, r = 60) {   // a sparse star shell: 1 draw call, light only from points
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, q = Math.sqrt(1 - u * u);
    pos.set([Math.cos(a) * q * r, u * r, Math.sin(a) * q * r], i * 3);
    const b = 0.35 + rnd() * 0.65, warm = rnd();
    col.set([b * (0.85 + 0.15 * warm), b * 0.9, b * (1 - 0.15 * warm)], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false }));
}
export function disposeScene(scene) {
  scene?.traverse(o => {
    o.geometry?.dispose(); const m = o.material; if (!m) return;
    (Array.isArray(m) ? m : [m]).forEach(m => {
      for (const k in m) if (m[k]?.isTexture) m[k].dispose();
      if (m.uniforms) Object.values(m.uniforms).forEach(u => u.value?.isTexture && u.value.dispose());
      m.dispose();
    });
  });
}

// ---------- easing / tween ----------
export const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const tweens = new Set();
export function tween(ms, fn, done) {   // fn(k 0..1 eased); returns a cancel function
  const tw = { t0: performance.now(), ms, fn, done }; tweens.add(tw);
  return () => tweens.delete(tw);
}
function runTweens(now) {
  for (const tw of [...tweens]) {
    const k = Math.min(1, (now - tw.t0) / tw.ms); tw.fn(ease(k), k);
    if (k >= 1) { tweens.delete(tw); tw.done?.(); }
  }
  return tweens.size > 0;
}

// ---------- DOM: hit boxes that follow 3D things ----------
const hits = document.getElementById('hits');
export function makeHit(opts) {   // {label, cls, dwell, onChoose, data}
  const el = document.createElement('div');
  el.className = 'hit ' + (opts.cls || '');
  el.dataset.dwell = String(opts.dwell || 1300);
  if (!opts.edge) el.setAttribute('data-ring', '');
  if (opts.data) Object.entries(opts.data).forEach(([k, v]) => el.dataset[k] = v);
  if (opts.html) el.innerHTML = opts.html;
  el.addEventListener('choose', () => opts.onChoose?.(el));
  el.style.display = 'none';
  hits.appendChild(el);
  return el;
}
export function place(el, x, y, w, h, show = true) {
  if (!show) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
  el.style.display = '';
  el.style.transform = `translate(${Math.round(x - w / 2)}px,${Math.round(y - h / 2)}px)`;
  el.style.width = Math.round(w) + 'px'; el.style.height = Math.round(h) + 'px';
}
const _v = new THREE.Vector3();
export function project(v3, camera) {   // world point → {x, y, z} in CSS px (z > 1 = behind)
  _v.copy(v3).project(camera);
  return { x: (_v.x + 1) * 960, y: (1 - _v.y) * 540, z: _v.z };
}

// ---------- the card (planets, countries, landmarks) ----------
const card = document.getElementById('card');
export const Card = {
  open: false, data: null,
  show(d) {   // d: {title:{pt,en}, pic:html, kid:{pt,en}, more:{pt,en}, facts:[{icon,text:{pt,en}}], side:'left'|'right', speak:true}
    this.data = d; this.open = true; this.render();
    card.className = 'card on ' + (d.side || 'left') + (d.cls ? ' ' + d.cls : '');
    if (d.speak !== false) this.say();
  },
  say() { const d = this.data; if (!d) return; if (d.say) return d.say();   // a recorded voice
    T.speak([T.t(d.title), d.kid ? T.t(d.kid) : '', ...(d.facts || []).map(f => T.t(f.text))].filter(Boolean).join('. ')); },
  render() {
    const d = this.data; if (!d) return;
    card.querySelector('.pic').innerHTML = d.pic || '';
    card.querySelector('h2').textContent = T.t(d.title);
    card.querySelector('.kid').textContent = d.kid ? T.t(d.kid) : '';
    card.querySelector('.facts').innerHTML = (d.facts || []).map(f => `<li><span class="fi">${f.icon}</span><span></span></li>`).join('');
    card.querySelectorAll('.facts li span:last-child').forEach((s, i) => s.textContent = T.t(d.facts[i].text));
    card.querySelector('.more').textContent = d.more ? T.t(d.more) : '';
  },
  hide() { if (!this.open) return; this.open = false; card.className = 'card'; this.data?.onClose?.(); this.data = null; },
};
document.getElementById('cardClose').addEventListener('choose', () => Card.hide());
document.getElementById('cardSay').addEventListener('choose', () => Card.say());
document.addEventListener('langchange', () => { Card.render(); words(); });

// little words on the page (data-t keys)
export const WORDS = {
  close: { pt: 'Fechar', en: 'Close' }, again: { pt: 'Ouvir', en: 'Listen' },
  whatIf: { pt: 'E se o asteroide...', en: 'What if the asteroid...' },
  famReal: { pt: 'Vida real', en: 'Real life' }, famRaptor: { pt: 'Raptores', en: 'Raptors' }, famNeander: { pt: 'Neandertais', en: 'Neanderthals' },
  hits: { pt: 'Acerta', en: 'Hits' }, hitsSub: { pt: 'O último dia dos dinossauros', en: "The dinosaurs' last day" },
  misses: { pt: 'Falha', en: 'Misses' }, missesSub: { pt: 'Os raptores continuam', en: 'The raptors live on' },
  valley: { pt: 'Visitar os dinossauros', en: 'Visit the dinosaurs' },
  credits: { pt: 'Texturas: Solar System Scope (CC BY 4.0), NASA Blue Marble, Natural Earth · Mapas antigos: PALEOMAP PaleoDEMs, Scotese & Wright 2018 (CC BY 4.0)', en: 'Textures: Solar System Scope (CC BY 4.0), NASA Blue Marble, Natural Earth · Ancient maps: PALEOMAP PaleoDEMs, Scotese & Wright 2018 (CC BY 4.0)' },
  nogl: { pt: 'Este ecrã não consegue mostrar 3D: aqui fica a versão simples.', en: 'This screen cannot show 3D: here is the simple version.' },
};
export function words() { document.querySelectorAll('[data-t]').forEach(el => { const w = WORDS[el.dataset.t]; if (w) el.textContent = T.t(w); }); }
words();

// ---------- toast (short big words in the middle top) ----------
const toastEl = document.getElementById('toast'); let toastTimer = 0;
export function toast(text, ms = 1800) {
  toastEl.textContent = text; toastEl.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms);
}

// ---------- renderer + quality step ----------
const canvas = document.getElementById('view');
function makeRenderer() {
  if (Q.get('nogl') === '1') return null;
  try {
    const t = document.createElement('canvas');
    if (!t.getContext('webgl2')) return null;   // three r187 needs WebGL 2 (A0)
    return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
}
ctx.renderer = makeRenderer();
ctx.gl = !!ctx.renderer;
function applyQuality() { if (ctx.renderer) { ctx.renderer.setPixelRatio(ctx.quality); ctx.renderer.setSize(1920, 1080, false); } }
applyQuality();
if (ctx.renderer) {
  ctx.renderer.setClearColor(0x000000, 1);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
}

// ---------- levels ----------
const veil = document.getElementById('veil');
function build(name, opts) {
  ctx.name = name; document.body.dataset.level = name;
  ctx.level = LEVELS[name](ctx, opts || {});
  history.replaceState(null, '', '?' + new URLSearchParams({ ...Object.fromEntries(Q), level: name, ...(opts?.c ? { c: opts.c } : {}) }));
}
function teardown() {
  Card.hide();
  if (!ctx.level) return;
  ctx.level.dispose?.(); disposeScene(ctx.level.scene); ctx.level = null;
  hits.innerHTML = '';
}
// go to another level: supports direct pixel-matched seamless dissolve (galaxy <-> earth) or smooth black veil glide
export function go(name, opts = {}) {
  if (ctx.gliding || !LEVELS[name]) return false;
  const fromName = ctx.name;
  const dir = ORDER.indexOf(name) > ORDER.indexOf(fromName) ? 1 : -1;
  ctx.gliding = true; ctx.lastInput = performance.now();
  // levels that share a scene (earth ↔ country) switch inside the level itself
  if (ctx.level?.switchTo && ctx.level.switchTo(name, opts, () => { ctx.gliding = false; })) {
    ctx.name = name; document.body.dataset.level = name;
    history.replaceState(null, '', '?' + new URLSearchParams({ ...Object.fromEntries(Q), level: name, ...(opts.c ? { c: opts.c } : {}) }));
    return true;
  }
  Card.hide();
  // Seamless crossfade between the final pixel-matched Blender frame (#cosmos) and live Earth (#view) or Dino Explorer (#dinoScene)!
  const cosmosEl = document.getElementById('cosmos');
  if (opts.seamless && fromName === 'galaxy' && (name === 'earth' || name === 'dino') && cosmosEl) {
    teardown();
    build(name, { ...opts, from: 1, seamless: true });
    // Keep the final rendered frame on top while the interactive scene paints underneath, then dissolve smoothly!
    cosmosEl.style.display = 'block';
    cosmosEl.style.transition = 'none';
    cosmosEl.style.opacity = '1';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      cosmosEl.style.transition = 'opacity .55s ease-out';
      cosmosEl.style.opacity = '0';
      setTimeout(() => { cosmosEl.style.display = ''; cosmosEl.style.opacity = ''; cosmosEl.style.transition = ''; ctx.gliding = false; }, 580);
    }));
    return true;
  }
  ctx.level?.leave?.(dir);
  veil.style.transition = 'opacity .42s ease-in'; veil.style.opacity = '1';
  setTimeout(() => {
    teardown(); build(name, { ...opts, from: dir });
    veil.style.transition = 'opacity .55s ease-out'; veil.style.opacity = '0';
    setTimeout(() => { ctx.gliding = false; }, 600);
  }, 520);
  return true;
}
export function out(toHub = false) {   // one level out; at the top only Back/Home leave for the hub
  if (ctx.name === 'solar') return go('galaxy', { from: -1 });
  if (ctx.name === 'dino') return go('galaxy', { from: -1, seamless: true });
  if (ctx.name === 'santa') return go('earth');
  const i = ORDER.indexOf(ctx.name);
  for (let j = i - 1; j >= 0; j--) if (LEVELS[ORDER[j]]) return go(ORDER[j], { c: ctx.level?.country, seamless: ctx.name === 'earth' && ORDER[j] === 'galaxy' });
  if (toHub) home();
  return false;
}
// the drift (dino story, Hits) ends at 48 N 10 E, 1.95 globe radii away with a 40 mm lens (28.4 deg tall): the same globe
// size with earth.js's 35 deg view is 1.76 radii (fitted on 70 places: 1 px rms)
const DRIFT_END_VIEW = { lon: 10, lat: 48, dist: 1.76, zi: 6 };
export function deeper(opts) {
  if (ctx.name === 'solar') return go('earth', { ...opts });
  // dino story: Hits and Misses both end with the drift to today's Earth, then fly to the family photos (Raptors first)
  if (ctx.name === 'galaxy' && ctx.story === 'dino' && ctx.dinoBranch) return go('earth', { ...opts, seamless: true, view: DRIFT_END_VIEW, photos: 'raptor' });
  const i = ORDER.indexOf(ctx.name);
  for (let j = i + 1; j < ORDER.length; j++) if (LEVELS[ORDER[j]] && ORDER[j] !== 'country') {
    return go(ORDER[j], { ...opts, seamless: ctx.name === 'galaxy' && ORDER[j] === 'earth' });
  }
  return false;
}
export function home() { T.leaveWith?.('#000'); location.href = '../../index.html'; }
document.getElementById('home').addEventListener('choose', home);
const solarToggle = document.getElementById('solarToggle');
if (solarToggle) {
  solarToggle.addEventListener('choose', () => {
    if (ctx.gliding) return;
    T.beep(880, 90);
    setPlaying(false);
    if (ctx.name === 'solar') go('galaxy', { from: -1 });
    else go('solar', { from: 1 });
  });
}
const orbitPop = document.getElementById('orbitPop');
if (orbitPop) {
  orbitPop.addEventListener('choose', () => {
    if (ctx.gliding) return;
    T.beep(988, 100);
    setPlaying(false);
    go('solar', { from: 1 });
  });
}
const playToggle = document.getElementById('playToggle');
if (playToggle) {
  playToggle.addEventListener('choose', () => {
    if (ctx.gliding) return;
    T.beep(ctx.playing ? 520 : 880, 80);
    if (ctx.playing) {
      setPlaying(false);
    } else {
      setPlaying(true);
      if (ctx.name !== 'galaxy') go('galaxy', { frame: 0 });
      else ctx.level?.startAutoplay?.();
    }
  });
}
const storyToggle = document.getElementById('storyToggle');
if (storyToggle) {
  storyToggle.addEventListener('choose', () => {
    if (ctx.gliding) return;
    T.beep(740, 90);
    const next = ctx.story === 'dino' ? 'world' : 'dino';
    setStory(next);
    ctx.dinoBranch = null;
    // jump close to where the storylines part (Earth, f249) so the kid sees the chosen story right away
    go('galaxy', { frame: next === 'dino' ? 246 : 230 });
  });
}
document.addEventListener('back', () => { if (Card.open) { Card.hide(); return; } if (!ctx.gliding) out(true); });

// ---------- wheel ladder: one notch = one small step; the level says when a threshold is crossed ----------
let lastStep = 0, wheelAcc = 0, lockUntil = 0;
addEventListener('wheel', e => {
  e.preventDefault();
  const now = performance.now(); ctx.lastInput = now;
  if (ctx.gliding || now < lockUntil) { wheelAcc = 0; return; }
  const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
  // Levels that opt into continuous scroll scrubbing (e.g. cinema cosmos) get raw deltas directly
  if (ctx.level?.scroll) {
    if (Card.open && ctx.level?.cardOnWheel !== false) Card.hide();
    const r = ctx.level.scroll(dy);
    if (r === 'in' && deeper()) lockUntil = now + 1500;
    else if (r === 'out' && out() !== false) lockUntil = now + 1500;
    return;
  }
  wheelAcc += dy;
  if (Math.abs(wheelAcc) < 30 && now - lastStep < 400) return;   // trackpads: gather small deltas into one notch
  if (now - lastStep < 140) return;                               // never two steps from one click of the wheel
  const dir = wheelAcc > 0 ? 1 : -1; wheelAcc = 0; lastStep = now;
  if (Card.open && ctx.level?.cardOnWheel !== false) Card.hide();
  const r = ctx.level?.wheel?.(dir);
  if (r === 'in' && deeper()) lockUntil = now + 1500;
  else if (r === 'out' && out() !== false) lockUntil = now + 1500;
}, { passive: false });

// ---------- pointer + drag (shared; levels read ctx.pointer) ----------
addEventListener('pointermove', e => { const f = window.atlasFit || { k: 1, x: 0, y: 0 }; ctx.pointer.x = (e.clientX - f.x) / f.k; ctx.pointer.y = (e.clientY - f.y) / f.k;   // in the 1920x1080 frame
  ctx.lastInput = performance.now(); ctx.level?.pointermove?.(e); }, { passive: true });
addEventListener('pointerdown', e => { if (e.target.closest('.card, .tb-bar')) return; ctx.pointer.down = true; ctx.level?.pointerdown?.(e); });
addEventListener('pointerup', e => { ctx.pointer.down = false; ctx.level?.pointerup?.(e); });
addEventListener('keydown', e => { ctx.lastInput = performance.now(); ctx.level?.key?.(e); });

// ---------- loop: pauses (10 fps) when nothing moves for 10 s ----------
const probe = Q.get('probe') === '1' ? document.getElementById('probe') : null;
if (probe) probe.style.display = 'block';
let last = performance.now(), frames = [], slowSince = 0, lastRender = 0, seen = null, settled = 0;
function fps(now, ms = 1000) { const f = frames.filter(t => t >= now - ms); return f.length > 1 ? (f.length - 1) * 1000 / (f[f.length - 1] - f[0]) : 0; }
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const tw = runTweens(now);
  if (!ctx.level) return;
  const busy = ctx.level.update(dt, now) || tw || ctx.gliding || now - ctx.lastInput < 10000;
  if (!busy && now - lastRender < 100) return;   // idle: ~10 fps (the Sun's slow shimmer keeps going)
  lastRender = now;
  if (ctx.renderer && ctx.level.scene) ctx.renderer.render(ctx.level.scene, ctx.level.camera);
  frames.push(now); while (frames.length && frames[0] < now - 3000) frames.shift();
  if (!busy) { slowSince = 0; return; }
  // automatic quality step: < 40 fps for 4 s, not while a level is still loading → 0.75 canvas scale until the page is opened again
  if (ctx.level !== seen) { seen = ctx.level; settled = now + 8000; slowSince = 0; }
  const f = fps(now);
  if (ctx.renderer && ctx.quality === 1 && now > settled && frames.length > 8 && f < 40) {
    if (!slowSince) slowSince = now;
    else if (now - slowSince > 4000) { ctx.quality = 0.75; applyQuality(); slowSince = 0; ctx.level.qualityChanged?.(); }
  } else slowSince = 0;
}
if (probe) setInterval(() => {
  const now = performance.now(), info = ctx.renderer?.info.render;
  window.atlasProbe = { level: ctx.name, fps: +fps(now).toFixed(1), calls: info?.calls ?? 0, tris: info?.triangles ?? 0, quality: ctx.quality };
  probe.textContent = `level ${ctx.name}  fps ${fps(now).toFixed(1)}  draw calls ${info?.calls ?? '-'}  quality ${ctx.quality}${ctx.gl ? '' : '  (no WebGL)'}`;
}, 500);
ctx.fps = () => fps(performance.now());
window.atlas = ctx;

export function start(first, opts) {
  if (!ctx.gl) { document.body.classList.add('nogl'); toast(T.t(WORDS.nogl), 4000); }
  build(first, opts);
  requestAnimationFrame(loop);
}
