// Atlas Europe view: the globe flies to Europe and every country gets a thin gold outline over the real Earth.
// The country under the pointer lights up and shows its small photo, without its name; choosing it opens the photo, the name and
// one spoken line. Portugal opens its own full view. The outlines and photos are only loaded when Europe is opened.
import { ctx, makeHit, place, project, Card, go } from './core.js';
import { EUROPE } from './europe-content.js';
import { thumb, photo, credit, say, hush } from './places.js';

const THREE = ctx.THREE, T = ctx.T, RAD = Math.PI / 180;
const HOME = { lon: 15, lat: 51.5, dist: 2.12 }, NEAR = 1.55;          // the whole of Europe; one scroll step closer
const TINY = ['ad', 'li', 'lu', 'mt', 'mc', 'sm', 'va'];                // too small to see: drawn as a dot, easy to point at
const LABEL = { no: [9.2, 61.3], hr: [16.2, 45.5], ru: [40, 57], fr: [2.4, 46.6], gb: [-1.6, 52.8], gr: [22, 39.4], it: [12.6, 42.9] };
const TAG = { lon: 22, lat: 56 };
const FLAG = `<svg viewBox="0 0 300 200" aria-hidden="true"><rect width="300" height="200" fill="#039"/>${Array.from({ length: 12 }, (_, i) =>
  `<path fill="#fc0" transform="translate(${150 + 66 * Math.sin(i * Math.PI / 6)} ${100 - 66 * Math.cos(i * Math.PI / 6)}) scale(12)" d="M0-1 .225-.309.951-.309.363.118.588.809 0 .382-.588.809-.363.118-.951-.309-.225-.309z"/>`).join('')}</svg>`;

let data = null;
const load = () => data || (data = fetch('assets/europe.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(j => j.countries).catch(() => (data = null)));

const inRing = (ring, x, y) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2); };
function centre(r) {
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; x += (r[j][0] + r[i][0]) * f; y += (r[j][1] + r[i][1]) * f; }
  return a ? [x / (3 * a), y / (3 * a)] : r[0];
}

// k: the earth level's insides { S, camera, globe, cloud, ll, yawFor }, flyTo from country.js
export function attachEurope(k, flyTo) {
  const { level, S, camera, globe, cloud, ll, yawFor } = k;
  let map = null, built = null, on = false, sel = null, armed = false, from = null, keys = false, near = false, vis = 0;
  // over Europe the sun moves behind the viewer, so the land under the gold lines is bright; it goes back on leaving
  const light = globe.children.find(o => o.material?.uniforms?.day).material.uniforms.sunDir, day = light.value.clone(), high = new THREE.Vector3(0.1, 0.15, 1).setLength(1.35);
  light.value = day.clone();

  const tag = makeHit({ cls: 'country', data: { c: 'eu' }, html: `<span class="tag">${FLAG}<b></b></span>`,
    onChoose: () => { T.beep(988, 120); go('country', { c: 'eu' }); } });
  const hit = makeHit({ cls: 'eu', dwell: 1500, onChoose: () => sel && open(sel) });   // covers the map: one country is always the target
  const pic = document.createElement('div'); pic.className = 'eu-pic'; document.getElementById('hits').appendChild(pic);
  const shade = document.createElement('div'); shade.style.cssText = 'position:absolute;left:0;bottom:0;width:1920px;height:230px;pointer-events:none;opacity:0;background:linear-gradient(transparent,rgba(4,8,24,.82) 55%)';   // keeps the buttons readable over the bright desert
  document.getElementById('hits').prepend(shade);
  const names = () => { tag.querySelector('b').textContent = T.t({ pt: 'Europa', en: 'Europe' }); if (sel) hit.setAttribute('aria-label', T.t(EUROPE[sel].name)); };
  names(); document.addEventListener('langchange', names);

  function build(rings) {
    const codes = Object.keys(rings).filter(c => EUROPE[c]).sort((a, b) => area(rings[b][0]) - area(rings[a][0]));   // small ones on top
    const pos = [], idx = [], range = {}, seen = new Set(), all = [], lp = [], off = [], lIdx = [];
    const push = (lon, lat) => { const v = ll(lon, lat, 1.004); pos.push(v.x, v.y, v.z); };
    // a piece of outline: a flat ribbon, widened in the shader so it keeps its width in pixels. A border two countries share is drawn once.
    const seg = (a, b) => {
      const A = ll(a[0], a[1], 1.0045), B = ll(b[0], b[1], 1.0045), d = B.clone().sub(A), base = lp.length / 3;
      if (!d.lengthSq() || Math.hypot(a[0] - b[0], a[1] - b[1]) > 3) return;   // the long straight cut across Russia is not a border
      const n = d.clone().cross(A).normalize(), t = d.normalize();
      for (const [P, e] of [[A, -1], [B, 1]]) for (const w of [-1, 1]) { lp.push(P.x, P.y, P.z); off.push(n.x * w + t.x * e * .5, n.y * w + t.y * e * .5, n.z * w + t.z * e * .5, w); }
      const q = [base, base + 1, base + 2, base + 2, base + 1, base + 3], k = [String(a), String(b)].sort().join();
      lIdx.push(...q); if (!seen.has(k)) { seen.add(k); all.push(...q); }
    };
    for (const c of codes) {
      const start = idx.length, lStart = lIdx.length;
      for (const ring of rings[c]) {
        const flat = ring.slice(0, -1).map(p => new THREE.Vector2(p[0], p[1])), base = pos.length / 3;
        for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) idx.push(...f.map(i => i + base));
        flat.forEach(p => push(p.x, p.y));
        if (!TINY.includes(c)) for (let i = 0; i < ring.length - 1; i++) seg(ring[i], ring[i + 1]);
      }
      if (TINY.includes(c)) {
        const [lo, la] = centre(rings[c][0]), base = pos.length / 3, R = 0.36, n = 20, P = i => [lo + R * Math.cos(i / n * 2 * Math.PI) / Math.cos(la * RAD), la + R * Math.sin(i / n * 2 * Math.PI)];
        push(lo, la); for (let i = 0; i < n; i++) push(...P(i));
        for (let i = 0; i < n; i++) { idx.push(base, base + 1 + i, base + 1 + (i + 1) % n); seg(P(i), P((i + 1) % n)); }
      }
      range[c] = { start, count: idx.length - start, lStart, lCount: lIdx.length - lStart, at: LABEL[c] || centre(rings[c][0]) };
    }
    const attr = (a, n) => new THREE.Float32BufferAttribute(a, n), P3 = attr(pos, 3), L3 = attr(lp, 3), O4 = attr(off, 4);
    const geo = (p, i, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', p); if (o) g.setAttribute('off', o); g.setIndex(i); return g; };
    // drawn on top of the globe in this order; no depth test, so the flat pieces never sink into the round Earth
    const m = o => ({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide, ...o });
    const gold = (color, px, glow) => new THREE.ShaderMaterial({ ...m({}), uniforms: { c: { value: new THREE.Color().setHex(color, THREE.LinearSRGBColorSpace) }, o: { value: 0 }, px: { value: px }, glow: { value: glow } },
      vertexShader: 'attribute vec4 off; uniform float px; varying float w; void main(){ w = off.w; vec4 p = modelViewMatrix * vec4(position, 1.); float s = px * -p.z / (projectionMatrix[1][1] * 540.); gl_Position = projectionMatrix * (p + vec4(mat3(modelViewMatrix) * off.xyz * s, 0.)); }',
      fragmentShader: 'uniform vec3 c; uniform float o, px, glow; varying float w; void main(){ float d = abs(w) * px, core = 1. - smoothstep(px * .3, px * .3 + 1.2, d), g = 1. - abs(w); gl_FragColor = vec4(c, o * max(core, glow * g * g)); }' });
    const land = c => new THREE.MeshBasicMaterial(m({ color: c }));
    const edge = new THREE.Mesh(geo(L3, all, O4), gold(0xffd257, 2, 0));
    const hot = new THREE.Mesh(geo(P3, idx), land(0xffc83d)), hotEdge = new THREE.Mesh(geo(L3, lIdx, O4), gold(0xffe9a0, 6, .45));
    hot.geometry.setDrawRange(0, 0); hotEdge.geometry.setDrawRange(0, 0);
    // the tiny countries: a small gold dot inside a ring
    const first = Math.min(...TINY.filter(c => range[c]).map(c => range[c].start)), dots = new THREE.Mesh(geo(P3, idx), land(0xffd257));
    dots.geometry.setDrawRange(first, idx.length - first);
    map = new THREE.Group(); [edge, hot, dots, hotEdge].forEach((o, i) => { o.renderOrder = 10 + i; o.frustumCulled = false; map.add(o); });
    map.visible = false; globe.add(map);
    built = { rings, codes, range, edge, hot, hotEdge, dots };
  }

  function select(c) {
    if (c === sel) return;
    sel = c;
    const r = c && built.range[c];
    built.hot.geometry.setDrawRange(r ? r.start : 0, r ? r.count : 0);
    built.hotEdge.geometry.setDrawRange(r ? r.lStart : 0, r ? r.lCount : 0);
    document.body.dataset.eu = c || '';
    if (!c) return;
    pic.innerHTML = thumb(c === 'pt' ? 'porto' : 'eu-' + c); names();
    // a new country: the dwell starts again (leave the target and come back)
    if (T.hovered === hit) {
      hit.style.pointerEvents = 'none'; nudge(); hit.style.pointerEvents = ''; nudge();
    }
  }
  const nudge = () => dispatchEvent(new PointerEvent('pointermove', { clientX: T.pointer.x, clientY: T.pointer.y, pointerType: 'mouse' }));

  function open(c) {
    if (Card.open || S.fly) return;
    if (c === 'pt') { level.pick('pt'); return; }
    const d = EUROPE[c], id = 'eu-' + c;
    Card.show({ title: d.name, kid: d.line, more: credit(id), pic: photo(id), side: 'left', cls: 'photo',
      say: () => say(id, `${T.t(d.name)}. ${T.t(d.line)}`), onClose: () => { hush(); rearm(); } });
  }
  // after arriving or closing a photo, a pointer that lies still chooses nothing
  function rearm() { armed = false; from = { x: ctx.pointer.x, y: ctx.pointer.y }; if (!keys) select(null); }

  const ray = new THREE.Raycaster(), ball = new THREE.Sphere(new THREE.Vector3(), 1.004), at = new THREE.Vector3(), ndc = new THREE.Vector2();
  function under(x, y) {   // the country at a screen point: a dot first, then the piece, then the nearest one within 40 px
    for (const c of TINY) { const p = built.range[c] && project(globe.localToWorld(ll(...built.range[c].at, 1.004)), camera); if (p && Math.hypot(p.x - x, p.y - y) < (c === sel ? 34 : 24)) return c; }
    const find = (px, py) => {
      ray.setFromCamera(ndc.set(px / 960 - 1, 1 - py / 540), camera);
      if (!ray.ray.intersectSphere(ball, at)) return null;
      const v = globe.worldToLocal(at.clone()).normalize(), lat = Math.asin(v.y) / RAD, lon = Math.atan2(-v.z, v.x) / RAD;
      for (const c of [...built.codes].reverse()) if (built.rings[c].some(r => inRing(r, lon, lat))) return c;
      return null;
    };
    const c = find(x, y); if (c) return c;
    for (const d of [14, 28, 40]) for (let i = 0; i < 8; i++) { const f = find(x + d * Math.cos(i * Math.PI / 4), y + d * Math.sin(i * Math.PI / 4)); if (f) return f; }
    return null;
  }

  // arrows: to the nearest country that way; Enter opens it. With nothing that way the arrow goes on to the buttons.
  function key(e) {
    if (!on || Card.open || S.fly || !built) return;
    const f = document.querySelector('.tb-focus'); if (f && f !== hit && f.offsetParent) return;
    if (e.key === 'Enter' || e.key === 'OK') { if (sel) { ctx.lastInput = performance.now(); e.stopPropagation(); e.preventDefault(); open(sel); } return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
    const P = c => project(globe.localToWorld(ll(...built.range[c].at, 1.004)), camera);
    let best = null, bd = 1e9;
    if (!sel) best = 'fr';
    else { const o = P(sel); for (const c of built.codes) { if (c === sel) continue; const p = P(c), dx = p.x - o.x, dy = p.y - o.y, along = dx * d[0] + dy * d[1], side = Math.abs(dx * d[1]) + Math.abs(dy * d[0]);
      if (along < 6 || side > along * 1.6) continue; const s = along + 1.3 * side; if (s < bd) { bd = s; best = c; } } }
    if (!best) return;
    ctx.lastInput = performance.now(); e.stopPropagation(); e.preventDefault();
    keys = true; from = { x: ctx.pointer.x, y: ctx.pointer.y }; select(best); T.beep(660, 50);
    if (near) { const [lo, la] = built.range[best].at; flyTo(yawFor(lo), la * RAD, NEAR, 0, 350); }
  }
  addEventListener('keydown', key, true);

  return {
    active: () => on,
    enter(ms, done) {
      on = true; near = false; keys = false; rearm0();
      S.mode = 'country'; S.country = 'eu'; for (const n in S.lit) S.lit[n] = 0; S.vYaw = S.vPitch = 0;
      Card.hide();
      load().then(j => { if (j && !built && on) build(j); });
      flyTo(yawFor(HOME.lon), HOME.lat * RAD, HOME.dist, 0, ms, () => { rearm0(); done?.(); });
    },
    leave() { on = false; if (built) select(null); document.body.dataset.eu = ''; },
    wheel(dir) {   // one step closer, one step back, then out
      if (S.fly || Card.open) return null;
      if (dir > 0) { if (!near) { near = true; const a = sel ? built.range[sel].at : [HOME.lon, HOME.lat]; flyTo(yawFor(a[0]), a[1] * RAD, NEAR, 0, 700); } return null; }
      if (near) { near = false; flyTo(yawFor(HOME.lon), HOME.lat * RAD, HOME.dist, 0, 700); return null; }
      return 'out';
    },
    update(dt, pt) {   // pt: Portugal's tag, which this one never covers
      const a = project(globe.localToWorld(ll(TAG.lon, TAG.lat)), camera);
      const v = globe.localToWorld(ll(TAG.lon, TAG.lat)).normalize();
      place(tag, Math.max(a.x, pt.a.x + pt.w / 2 + 130), Math.min(a.y, pt.a.y - 30), 240, 220, v.z > 0.3 && S.mode === 'globe' && !S.fly);
      if (!built) { place(hit, 0, 0, 0, 0, false); pic.style.display = 'none'; return; }
      const f = Math.min(1, dt * 4), want = on ? 1 : 0;
      vis += (want - vis) * f; light.value.lerpVectors(day, high, vis); shade.style.opacity = vis.toFixed(2);
      built.edge.material.uniforms.o.value = 0.8 * vis; built.hotEdge.material.uniforms.o.value = vis; built.hot.material.opacity = 0.3 * vis; built.dots.material.opacity = 0.6 * vis;
      map.visible = vis > 0.02; cloud.visible = vis < 0.4;
      const p = ctx.pointer, live = on && !S.fly && !Card.open;
      if (live && p.x >= 0) {
        if (!armed && from && Math.hypot(p.x - from.x, p.y - from.y) > 50) { armed = true; keys = false; }
        if (armed && !keys && (T.hovered === hit || !T.hovered)) {
          select(under(p.x, p.y));
          if (near) {   // closer: the map slides while the pointer is near an edge
            const e = (q, m) => q < 220 ? (q - 220) / 220 : q > m - 220 ? (q - m + 220) / 220 : 0;
            S.yaw -= e(p.x, 1920) * 0.35 * dt; S.pitch -= e(p.y, 1080) * 0.25 * dt;
            S.yaw = Math.max(yawFor(45), Math.min(yawFor(-18), S.yaw)); S.pitch = Math.max(37 * RAD, Math.min(66 * RAD, S.pitch));
          }
        }
        if (keys) armed = false;
      }
      place(hit, 960, 540, 1920, 1080, !!(live && sel));
      if (!live || !sel) { pic.style.display = 'none'; return; }
      const q = project(globe.localToWorld(ll(...built.range[sel].at, 1.01)), camera), up = q.y > 420;
      const y = up ? q.y - 175 : q.y + 175;
      pic.style.display = 'block'; pic.classList.toggle('below', !up);
      pic.style.transform = `translate(${Math.round(Math.max(150, Math.min(1770, q.x)) - 130)}px,${Math.round(Math.max(130, Math.min(950, y)) - 110)}px)`;
    },
    dispose() { removeEventListener('keydown', key, true); document.removeEventListener('langchange', names); pic.remove(); shade.remove(); document.body.dataset.eu = '';
      if (built) [built.edge, built.hot, built.hotEdge, built.dots].forEach(o => { o.geometry.dispose(); o.material.dispose(); }); },
  };
  function rearm0() { armed = false; from = { x: ctx.pointer.x, y: ctx.pointer.y }; if (built) select(null); }
}
