// Atlas Earth globe level (spec §1.3, §3, §4): day map, night lights on the dark side, clouds, a fresnel rim.
// Pointer in the outer 30% of the globe spins it that way (faster towards the rim, easing to a stop in the middle);
// drag rotates with momentum; the wheel zooms in steps; D-pad turns it. Portugal, Mexico and Japan light up and are picked by
// dwell (DOM hit boxes ≥ 220 px follow them); every other country is dimmed and not pickable.
import { ctx, register, tex, stars, makeHit, place, project, go, Card } from './core.js';
import { attachCountry, family, countryCard } from './country.js';
import { COUNTRIES } from './content.js';
import { FLAGS } from './flags.js';

const THREE = ctx.THREE, T = ctx.T;
const DIST = [6.2, 5.1, 4.2, 3.4, 2.75, 2.25, 1.85];   // zoom ladder (camera distance, globe radius 1)
const START = 2, FOV = 35;
const BOX = { lon0: -32, lon1: 6, lat0: 26, lat1: 45 };   // the PT/ES mask covers Iberia + Azores, Madeira, Canaries
const SUN = new THREE.Vector3(0.9, 0.35, 0.75).normalize();   // light from front-right: most of the face is day

export function ll(lon, lat, r = 1) {   // lon/lat (deg) → point on the globe (three.js SphereGeometry UVs)
  const a = lon * Math.PI / 180, b = lat * Math.PI / 180;
  return new THREE.Vector3(Math.cos(b) * Math.cos(a) * r, Math.sin(b) * r, -Math.cos(b) * Math.sin(a) * r);
}
export const yawFor = lon => -Math.PI / 2 - lon * Math.PI / 180;   // globe yaw that puts this longitude in front
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

let borders = null;
const bordersReady = fetch('assets/borders.json').then(r => r.json()).then(j => (borders = j.countries)).catch(() => null);

function maskTexture() {   // R = Portugal, inside the BOX (1024x512 canvas, filled rings)
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter';
  const px = (lon, lat) => [(lon - BOX.lon0) / (BOX.lon1 - BOX.lon0) * W, (BOX.lat1 - lat) / (BOX.lat1 - BOX.lat0) * H];
  for (const [k, col] of [['pt', '#ff0000']]) {
    x.fillStyle = col;
    for (const ring of borders[k].rings) { x.beginPath(); ring.forEach(([lo, la], i) => { const [a, b] = px(lo, la); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

const EARTH_VS = `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
  void main(){ vUv=uv; vP=(modelMatrix*vec4(position,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const EARTH_FS = `uniform sampler2D day, night, mask, detail; uniform vec3 sunDir; uniform vec4 box; uniform vec2 glow, keep; uniform float dim, pulse;
  varying vec2 vUv; varying vec3 vN; varying vec3 vP;
  void main(){
    vec3 N=normalize(vN), V=normalize(cameraPosition-vP); float l=dot(N,sunDir); float k=smoothstep(-0.12,0.28,l);
    vec3 d=texture2D(day,vUv).rgb, nt=texture2D(night,vUv).rgb;
    vec2 mu=(vUv-box.xy)/(box.zw-box.xy); vec2 m=vec2(0.0);
    // sampled outside any branch (no derivative seams); faded in at the box edge
    vec2 mc=clamp(mu,0.0,1.0); float ib=smoothstep(0.0,0.02,mu.x)*smoothstep(1.0,0.98,mu.x)*smoothstep(0.0,0.03,mu.y)*smoothstep(1.0,0.97,mu.y);
    m=texture2D(mask,mc).rg*step(0.001,ib); d=mix(d,texture2D(detail,mc).rgb,ib);   // sharper Iberia crop
    vec3 c=mix(nt*vec3(1.25,1.1,0.9), d*(0.3+1.0*max(l,0.0)), k);
    float sea=smoothstep(0.02,0.12,d.b-d.r)*(1.0-smoothstep(0.35,0.6,d.r));   // the sun glints on the sea, dusk is warm, the edge is hazy
    c+=vec3(0.45,0.72,1.0)*(pow(max(dot(N,normalize(sunDir+V)),0.0),40.0)*0.26*sea*k);
    c+=d*vec3(1.0,0.38,0.1)*(smoothstep(-0.12,0.04,l)*(1.0-smoothstep(0.04,0.26,l))*0.55);
    c=mix(c,vec3(0.36,0.62,1.0)*(0.10+0.90*k),pow(1.0-max(dot(N,V),0.0),3.0)*0.62);
    float inside=max(m.r*keep.x,m.g*keep.y), hl=dot(m,glow);
    c*=mix(dim,1.0,inside);
    c+=vec3(1.0,0.74,0.2)*hl*(0.20+0.10*pulse)*(0.4+0.6*k);
    gl_FragColor=vec4(c,1.0); }`;
const CLOUD_FS = `uniform sampler2D clouds; uniform vec3 sunDir; uniform float dim; varying vec2 vUv; varying vec3 vN;
  void main(){ float l=dot(normalize(vN),sunDir); float a=texture2D(clouds,vUv).r; a=smoothstep(0.15,0.9,a)*0.85;
    float k=smoothstep(-0.1,0.3,l); gl_FragColor=vec4(vec3(1.0)*(0.25+0.85*max(l,0.0))*dim, a*(0.06+0.94*k)); }`;
const ATMO_VS = `varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vW=normalize(mat3(modelMatrix)*normal); vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`;
// brightest at the planet's edge, fading to nothing outside; stronger on the day side
const ATMO_FS = `uniform vec3 sunDir; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ float f=clamp(abs(dot(normalize(vN),normalize(vV)))/0.45,0.0,1.0); f=f*f*f;
  gl_FragColor=vec4(0.28,0.58,1.0,1.0)*f*(0.30+0.75*smoothstep(-0.35,0.45,dot(normalize(vW),sunDir))); }`;

function makeEarth(ctx, opts) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.05, 200);
  const S = {   // globe state
    yaw: yawFor(-6), pitch: 0.5, vYaw: 0, vPitch: 0, zi: START,
    dist: opts.seamless ? DIST[START] : (opts.from === -1 ? 1.6 : opts.from === 1 ? 12 : DIST[START]),
    drag: null, glow: { pt: 0, mx: 0, jp: 0 }, lit: { pt: 0, mx: 0, jp: 0 }, mode: 'globe', fly: null, country: null,
  };
  // #1215 opts.view {lon, lat, dist, zi}: open on the exact view the last rendered frame showed (the dino story's drift ends
  // close on Europe), so the dissolve has no jump; the globe then settles on the zoom step zi
  if (opts.view) { S.yaw = yawFor(opts.view.lon); S.pitch = opts.view.lat * Math.PI / 180; S.dist = S.rest = opts.view.dist; S.zi = opts.view.zi; }
  const globe = new THREE.Group(); scene.add(globe);
  const mat = new THREE.ShaderMaterial({
    uniforms: { day: { value: tex('earth_day.jpg', false) }, night: { value: tex('earth_night.jpg', false) }, mask: { value: null }, detail: { value: tex('iberia_day.jpg', false) },
      sunDir: { value: SUN }, box: { value: new THREE.Vector4((BOX.lon0 + 180) / 360, (BOX.lat0 + 90) / 180, (BOX.lon1 + 180) / 360, (BOX.lat1 + 90) / 180) },
      glow: { value: new THREE.Vector2() }, keep: { value: new THREE.Vector2(1, 1) }, dim: { value: 1 }, pulse: { value: 0 } },
    vertexShader: EARTH_VS, fragmentShader: EARTH_FS,
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat); globe.add(earth);
  const cloudMat = new THREE.ShaderMaterial({ uniforms: { clouds: { value: tex('earth_clouds.jpg', false) }, sunDir: { value: SUN }, dim: { value: 1 } },
    vertexShader: EARTH_VS, fragmentShader: CLOUD_FS, transparent: true, depthWrite: false });
  const cloud = new THREE.Mesh(new THREE.SphereGeometry(1.008, 96, 64), cloudMat); globe.add(cloud);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.12, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { sunDir: { value: SUN } }, vertexShader: ATMO_VS, fragmentShader: ATMO_FS }));
  scene.add(atmo, stars(1400, 80));

  // Portugal / Mexico / Japan: outline lines (one draw call each) + hit boxes with a flag tag
  const lines = {}, boxes = {};
  bordersReady.then(b => {
    if (!b || !ctx.level || ctx.level.scene !== scene) return;
    mat.uniforms.mask.value = maskTexture();
    for (const k of ['pt', 'mx', 'jp']) {   // outline (no Japan in borders.json yet)
      if (!b[k]) continue;
      const pts = [];
      for (const ring of b[k].rings) for (let i = 0; i < ring.length - 1; i++) pts.push(ll(...ring[i], 1.0025), ll(...ring[i + 1], 1.0025));
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      lines[k] = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.55, depthWrite: false }));
      globe.add(lines[k]);
    }
  });
  for (const k of ['pt', 'mx', 'jp']) {   // hit boxes with a flag tag
    boxes[k] = makeHit({ cls: 'country', data: { c: k }, html: `<span class="tag">${FLAGS[k]}<b></b></span>`,
      onChoose: () => level.pick(k) });
  }
  const tagNames = () => { for (const k in boxes) boxes[k].querySelector('b').textContent = T.t(COUNTRIES[k].name); };
  tagNames(); document.addEventListener('langchange', tagNames);

  // anchors for the boxes (mainland label points) and an east-west span to size them
  const ANCHOR = { pt: [-8.0, 39.6], mx: [-101.5, 23.5], jp: [138.2, 36.6] },
    SPAN = { pt: [[-9.3, 39.6], [-6.4, 39.6]], mx: [[-110, 23.5], [-92, 23.5]], jp: [[131, 36.6], [142, 36.6]] };
  const camDir = new THREE.Vector3(), tmp = new THREE.Vector3();
  const rPx = () => 540 / Math.tan(FOV / 2 * Math.PI / 180) * Math.tan(Math.asin(Math.min(0.999, 1 / S.dist)));

  function steer(dt) {   // edge-steer: target spin from where the pointer is on the globe
    let tx = 0, ty = 0;
    const p = ctx.pointer, hov = T.hovered;
    if (!S.drag && !S.fly && S.mode === 'globe' && p.x >= 0 && !(hov && hov.closest('#hits, .card, .tb-bar'))) {
      const R = Math.min(rPx(), 500), dx = p.x - 960, dy = p.y - 540, d = Math.hypot(dx, dy) / R;
      const s = d < 0.7 ? 0 : d < 1 ? (d - 0.7) / 0.3 : d < 1.5 ? 1 : 0;
      const max = 0.8 * Math.min(1, (S.dist - 1) / 3.2) + 0.15;
      if (s > 0) { tx = -dx / (d * R) * s * max; ty = -dy / (d * R) * s * max * 0.7; }
    }
    if (!S.drag) { const r = 1 - Math.exp(-dt * 3); S.vYaw += (tx - S.vYaw) * r; S.vPitch += (ty - S.vPitch) * r; }
  }

  const level = {
    scene, camera, S,
    get cardOnWheel() { return S.mode !== 'country'; },
    get country() { return S.country; },
    pick(k) {   // a country was chosen: fly down to it (no WebGL: just its card)
      T.beep(988, 120); document.body.dataset.picked = k;
      if (ctx.gl) go('country', { c: k }); else Card.show(countryCard(k));
    },
    wheel(dir) {
      if (S.fly) return null;
      if (S.mode === 'country') return level.countryWheel ? level.countryWheel(dir) : (dir < 0 ? 'out' : null);
      S.rest = null;   // the entry view (opts.view) holds until the first scroll
      if (dir > 0) {
        if (S.zi < DIST.length - 1) { S.zi++; return null; }
        // Keep zooming in past closest Earth globe -> fly straight into Portugal!
        level.pick('pt');
        return null;
      }
      if (S.zi === 0) return 'out';
      S.zi--; return null;
    },
    pointerdown(e) { if (S.mode !== 'globe' || e.target.closest('#hits .landmark')) return; S.drag = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 }; S.vYaw = S.vPitch = 0; },
    pointermove(e) {
      if (!S.drag || S.fly) return;
      const now = performance.now(), R = rPx(), dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y, dt = Math.max(8, now - S.drag.t) / 1000;
      S.yaw += dx / R; S.pitch = Math.max(-1.1, Math.min(1.1, S.pitch + dy / R));
      S.drag.vx = S.drag.vx * 0.6 + (dx / R / dt) * 0.4; S.drag.vy = S.drag.vy * 0.6 + (dy / R / dt) * 0.4;
      S.drag.x = e.clientX; S.drag.y = e.clientY; S.drag.t = now;
    },
    pointerup() { if (!S.drag) return; S.vYaw = S.drag.vx; S.vPitch = S.drag.vy; S.drag = null; },
    key(e) {
      if (S.mode !== 'globe') return;
      const k = e.key, imp = 1.4;
      if (k === 'ArrowLeft') S.vYaw += imp; else if (k === 'ArrowRight') S.vYaw -= imp;
      else if (k === 'ArrowUp') S.vPitch += imp * 0.6; else if (k === 'ArrowDown') S.vPitch -= imp * 0.6;
    },
    face(k) { const a = ANCHOR[k]; S.yaw = yawFor(a[0]); S.pitch = a[1] * Math.PI / 180; S.vYaw = S.vPitch = 0; },   // tests / D-pad helpers
    update(dt, now) {
      steer(dt);
      if (!S.fly) {
        S.yaw = wrap(S.yaw + S.vYaw * dt); S.pitch = Math.max(-1.1, Math.min(1.1, S.pitch + S.vPitch * dt));
        if (!S.drag && Math.abs(S.vYaw) < 0.002 && Math.abs(S.vPitch) < 0.002) S.vYaw = S.vPitch = 0;
        const want = S.mode === 'country' ? S.dist : (S.rest ?? DIST[S.zi]); S.dist += (want - S.dist) * (1 - Math.exp(-dt * 5));
      } else S.fly(now);
      globe.rotation.set(S.pitch, S.yaw, 0);
      cloud.rotation.y += dt * 0.012;
      camera.position.set(0, 0, S.dist); camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld(); globe.updateMatrixWorld();
      mat.uniforms.pulse.value = Math.sin(now / 380);
      const inCountry = S.mode === 'country' && S.country === 'pt';   // only Portugal has a mask: elsewhere keep the globe as it is
      mat.uniforms.dim.value += ((inCountry ? 0.45 : 0.62) - mat.uniforms.dim.value) * Math.min(1, dt * 4);
      cloudMat.uniforms.dim.value = inCountry ? 0.5 : 1;
      // boxes follow the countries; hover lights them up
      camDir.copy(camera.position).normalize();
      const pa = {};
      for (const k in boxes) {
        const w = globe.localToWorld(ll(...ANCHOR[k])), facing = tmp.copy(w).normalize().dot(camDir);
        const a = project(w, camera), e0 = project(globe.localToWorld(ll(...SPAN[k][0])), camera), e1 = project(globe.localToWorld(ll(...SPAN[k][1])), camera);
        pa[k] = { a, w: Math.max(220, Math.min(620, Math.hypot(e1.x - e0.x, e1.y - e0.y) * 1.1)), show: facing > 0.3 && S.mode === 'globe' && !S.fly };
        const hov = T.hovered === boxes[k] ? 1 : 0;
        S.glow[k] += (Math.max(hov, S.lit[k]) - S.glow[k]) * Math.min(1, dt * 6);
        if (lines[k]) lines[k].material.opacity = 0.45 + 0.55 * S.glow[k];
      }
      for (const k in pa) { const h = Math.max(220, pa[k].w * 0.7); place(boxes[k], pa[k].a.x, pa[k].a.y + h * 0.2, pa[k].w, h, pa[k].show); }
      mat.uniforms.glow.value.set(S.glow.pt, 0);
      if (inCountry) mat.uniforms.keep.value.set(1, 0); else mat.uniforms.keep.value.set(1, 1);
      level.afterUpdate?.(dt, now, pa);
      return !!(S.drag || S.fly || Math.abs(S.vYaw) + Math.abs(S.vPitch) > 0.003 || (S.mode === 'globe' && Math.abs(S.dist - (S.rest ?? DIST[S.zi])) > 0.003));
    },
    leave(dir) {   // glide out (dir -1: away to the solar system) or in
      const d0 = S.dist; S.fly = () => {}; const t0 = performance.now();
      S.fly = now => { const k = Math.min(1, (now - t0) / 560); S.dist = d0 + (dir < 0 ? 9 : -0.6) * k * k; };
    },
    dispose() { document.removeEventListener('langchange', tagNames); level.disposeCountry?.(); },
  };
  // arrive: glide from far (or near) to the rest distance
  attachCountry({ level, S, camera, globe, cloud, ll, yawFor, DIST });
  if (opts.country && ctx.gl) { S.mode = 'country'; level.enterCountry(opts.country, 1400); }
  else if (opts.photos && ctx.gl) {
    // #1215 end of the dino story: fly to the family photos, in the chosen version (Raptors) where a place has it
    const t0 = performance.now();
    const tryGo = () => {
      if (ctx.level !== level || S.mode !== 'globe') return;
      const ps = family.places || [];
      if (!ps.length) { if (performance.now() - t0 < 6000) setTimeout(tryGo, 500); return; }
      if (S.fly || ctx.gliding) { if (performance.now() - t0 < 10000) setTimeout(tryGo, 300); return; }
      const p = ps.find(q => family.has?.(q, opts.photos) && COUNTRIES[q.cc]) || ps.find(q => q.cc === 'pt') || ps.find(q => COUNTRIES[q.cc]);
      if (!p) return;
      if (family.has?.(p, opts.photos)) family.setMode(opts.photos);
      level.pick(p.cc);
      setTimeout(() => { if (ctx.name === 'country') level.openPlace?.(p); }, 2400);
    };
    setTimeout(tryGo, 1400);
  }
  else if (opts.autoplay && ctx.gl) {
    // Autoplay continuous tour: pause briefly on Earth, glide straight into Portugal, then open the first picture!
    setTimeout(() => {
      if (ctx.name === 'earth' && S.mode === 'globe' && !S.fly) {
        level.pick('pt');
        setTimeout(() => {
          if (ctx.name === 'country' && S.mode === 'country') level.countryWheel?.(1);
        }, 2400);
      }
    }, 1100);
  }
  else if (opts.from && !opts.seamless) { const d0 = S.dist, t0 = performance.now(); S.fly = now => { const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3); S.dist = d0 + (DIST[S.zi] - d0) * e; if (k >= 1) S.fly = null; }; }
  if (!ctx.gl) fallback(level);
  if (typeof window !== 'undefined') window.atlasEarth = level;
  return level;
}

// No WebGL: a still picture of the Earth and the same choices as DOM buttons.
function fallback(level) {
  const still = document.getElementById('still');
  still.innerHTML = `<div class="still-earth"></div><div class="still-row">${Object.keys(COUNTRIES).map(k => `<div class="still-btn" data-dwell="1300" data-c="${k}">${FLAGS[k]}<b></b></div>`).join('')}</div>`;
  const nm = () => still.querySelectorAll('.still-btn').forEach(b => b.querySelector('b').textContent = T.t(COUNTRIES[b.dataset.c].name));
  nm(); document.addEventListener('langchange', nm);
  still.querySelectorAll('.still-btn').forEach(b => b.addEventListener('choose', () => level.pick(b.dataset.c)));
}

register('earth', makeEarth);
register('country', (ctx, opts) => makeEarth(ctx, { ...opts, country: COUNTRIES[opts.c] || opts.c === 'eu' ? opts.c : 'pt' }));
export { makeEarth, BOX };
