// Atlas solar system level (spec §1.2, §4, §7, #1196):
// Scroll-driven true-scale -> 1,000x Sun shrink -> compressed Solar System model with Asteroid Belt & Kuiper Belt.
// When entering from the cosmos (opts.from === 1 or ?scale=0), starts at near-true scale showing how tiny Earth is
// next to the colossal Sun; scrolling smoothly shrinks the Sun (100% -> 0.1%) and pulls the planets & belts closer.
import { ctx, register, tex, glowTex, stars, makeHit, place, project, Card } from './core.js';
import { BODIES } from './content.js';

const THREE = ctx.THREE, T = ctx.T;
// name, texture, radius, orbit radius, orbit period (s), start angle
const PLANETS = [
  ['mercury', 'mercury.jpg', 0.24, 3.4, 26, 0.6], ['venus', 'venus.jpg', 0.38, 4.4, 40, 2.4],
  ['earth', 'earth_day.jpg', 0.42, 5.4, 56, 4.1], ['mars', 'mars.jpg', 0.32, 6.4, 76, 5.4],
  ['jupiter', 'jupiter.jpg', 0.95, 7.6, 120, 0.15], ['saturn', 'saturn.jpg', 0.78, 9.3, 170, 2.0],
  ['uranus', 'uranus.jpg', 0.55, 10.7, 230, 0.45], ['neptune', 'neptune.jpg', 0.53, 12.0, 300, 2.75],
];
const SUN_R = 1.45;
const CAM = new THREE.Vector3(0, 12.5, 18);

const SUN_VS = `varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV;
  void main(){ vUv=uv; vP=position; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`;
const SUN_FS = `uniform sampler2D map; uniform float t; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV;
  float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
  float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  void main(){
    vec3 p=vP*2.2;
    float v=n(p+vec3(0.,t*0.05,t*0.03))*0.55+n(p*2.1+vec3(t*0.08))*0.3+n(p*4.3-vec3(t*0.11))*0.15;
    vec2 uv=vUv+vec2(t*0.003,0.)+(v-0.5)*0.02;
    vec3 c=texture2D(map,uv).rgb*(0.7+0.7*v);
    c=mix(c,vec3(1.0,0.86,0.45),0.18);
    float limb=pow(max(dot(vN,vV),0.),0.5);
    c=c*(0.5+0.7*limb)+vec3(1.0,0.42,0.05)*pow(1.0-limb,2.0)*0.7;
    gl_FragColor=vec4(c*1.2,1.0); }`;

const WORDS = {
  real: { pt: 'O Sol é gigante — não cabemos todos no ecrã!', en: 'The Sun is huge — we can\'t all fit on one screen!' },
  shrink: { pt: 'A encolher o Sol (1000× mais pequeno)...', en: 'Shrinking the Sun (1,000× smaller)...' },
  closer: { pt: 'A aproximar os planetas e as cinturas...', en: 'Bringing planets and belts closer...' },
  model: { pt: 'Modelo do Sistema Solar', en: 'Solar System Model' },
  sunLbl: { pt: 'Sol', en: 'Sun' },
  distLbl: { pt: 'Distâncias', en: 'Distances' },
  asteroids: { pt: 'Cintura de Asteroides', en: 'Asteroid Belt' },
  kuiper: { pt: 'Cintura de Kuiper', en: 'Kuiper Belt' },
  earthTiny: { pt: 'Terra (somos nós!)', en: 'Earth (that\'s us!)' },
};

function ringGeometry(inner, outer) {
  const g = new THREE.RingGeometry(inner, outer, 96, 1), pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5); }
  return g;
}

// 1-draw-call procedural belt (Asteroid Belt or Kuiper Belt)
function makeBelt(count, rMin, rMax, ySpread, colA, colB, size, seed) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = rMin + (rnd() + rnd()) * 0.5 * (rMax - rMin);
    const y = (rnd() - 0.5) * ySpread;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(a) * r;
    const t = rnd(), b = 0.55 + rnd() * 0.45;
    col[i * 3] = (colA[0] + (colB[0] - colA[0]) * t) * b;
    col[i * 3 + 1] = (colA[1] + (colB[1] - colA[1]) * t) * b;
    col[i * 3 + 2] = (colA[2] + (colB[2] - colA[2]) * t) * b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
  return new THREE.Points(geo, mat);
}

function fmtPct(v) {
  if (v >= 10) return Math.round(v) + '%';
  if (v >= 1) return v.toFixed(1).replace(/\.0$/, '') + '%';
  return v.toFixed(2).replace(/0$/, '') + '%';
}

function makeSolar(ctx, opts) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 400);
  const scaleBar = document.getElementById('scaleBar');
  const scMsg = scaleBar.querySelector('.sc-msg');
  const scStats = scaleBar.querySelector('.sc-stats');
  scaleBar.classList.add('on');

  // scalePos: 0.0 (real-scale giant Sun) -> 0.5 (Sun shrunk 1000x) -> 1.0 (compressed Solar System model) -> 1.35 (zoom toward Earth)
  const qScale = ctx.Q.has('scale') ? Math.max(0, Math.min(1.35, Number(ctx.Q.get('scale')) || 0)) : null;
  const startScale = qScale !== null ? qScale : (opts.from === 1 ? 0 : opts.from === -1 ? 1.25 : 1.0);
  const S = {
    scalePos: startScale,
    scaleTarget: qScale !== null ? qScale : (opts.from === -1 ? 1.0 : startScale),
    time: 0, speed: 1, chosen: null, fly: null, overIn: 0, overOut: 0, lastHud: '',
  };
  scene.add(stars(1600, 150));

  // the Sun: shader sphere + additive glow sprites (corona + slow rays)
  const sunMat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex('sun.jpg', false) }, t: { value: 0 } }, vertexShader: SUN_VS, fragmentShader: SUN_FS });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_R, 64, 48), sunMat);
  const sunGroup = new THREE.Group(); sunGroup.add(sun); scene.add(sunGroup);
  const glow = (a, b) => new THREE.SpriteMaterial({ map: glowTex(a, b), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  [[4.6, 'rgba(255,210,120,0.95)', 'rgba(255,130,30,0.35)'], [7.5, 'rgba(255,170,70,0.45)', 'rgba(255,90,10,0.10)'], [12, 'rgba(255,140,50,0.18)', 'rgba(255,60,0,0.03)']]
    .forEach(([s, a, b]) => { const sp = new THREE.Sprite(glow(a, b)); sp.scale.set(s, s, 1); sunGroup.add(sp); });
  const rays = [0, 1, 2].map(i => { const sp = new THREE.Sprite(glow('rgba(255,200,120,0.30)', 'rgba(255,120,40,0.06)')); sp.material.rotation = i * Math.PI / 3; sp.scale.set(11, 0.9, 1); sunGroup.add(sp); return sp; });
  sun.renderOrder = 1;
  const light = new THREE.PointLight(0xfff1dd, 3.2, 0, 0); scene.add(light, new THREE.AmbientLight(0xffffff, 0.34));

  // orbits: one LineSegments for all eight (1 draw call)
  const op = [];
  for (const p of PLANETS) for (let i = 0; i < 128; i++) { const a = i / 128 * Math.PI * 2, b = (i + 1) / 128 * Math.PI * 2; op.push(new THREE.Vector3(Math.cos(a) * p[3], 0, Math.sin(a) * p[3]), new THREE.Vector3(Math.cos(b) * p[3], 0, Math.sin(b) * p[3])); }
  const orbits = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(op), new THREE.LineBasicMaterial({ color: 0x5c6b8a, transparent: true, opacity: 0.45, depthWrite: false }));
  scene.add(orbits);

  // Asteroid Belt (between Mars 6.4 and Jupiter 7.6) & Kuiper Belt (beyond Neptune 12.0) — 1 draw call each!
  const asteroidBelt = makeBelt(ctx.quality < 1 ? 800 : 1400, 6.72, 7.22, 0.32, [0.72, 0.64, 0.52], [0.52, 0.48, 0.44], 2.2, 404);
  const kuiperBelt = makeBelt(ctx.quality < 1 ? 650 : 1200, 12.6, 14.8, 0.75, [0.58, 0.74, 0.96], [0.76, 0.84, 0.95], 1.8, 909);
  scene.add(asteroidBelt, kuiperBelt);

  const bodies = [{ key: 'sun', obj: sunGroup, r: SUN_R, scale: 1, grow: 1 }];
  for (const [key, file, r, orbit, period, a0] of PLANETS) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshLambertMaterial({ map: tex(file) }));
    const g = new THREE.Group(); g.add(m); scene.add(g);
    const b = { key, obj: g, mesh: m, r, orbit, period, a0, scale: 1, grow: 1 };
    if (key === 'saturn') {
      const ring = new THREE.Mesh(ringGeometry(r * 1.25, r * 2.25), new THREE.MeshBasicMaterial({ map: tex('saturn_ring.png'), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2 + 0.45; ring.rotation.y = 0.15; g.add(ring);
    }
    if (key === 'earth') {
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshLambertMaterial({ map: tex('moon.jpg') }));
      b.moon = moon; g.add(moon);
    }
    m.rotation.z = key === 'uranus' ? 1.6 : 0.3;
    bodies.push(b);
  }
  const byKey = Object.fromEntries(bodies.map(b => [b.key, b]));
  for (const b of bodies) b.hit = makeHit({ cls: 'body ' + b.key, data: { b: b.key }, onChoose: () => level.choose(b.key) });

  // Subtle floating glass labels for milestones (Earth at real scale, Asteroid Belt & Kuiper Belt in model)
  const hitsEl = document.getElementById('hits');
  const mkTag = () => { const el = document.createElement('div'); el.className = 'belt-tag'; el.style.opacity = '0'; hitsEl.appendChild(el); return el; };
  const earthTag = mkTag(), astTag = mkTag(), kuiperTag = mkTag();
  function updateTagWords() {
    earthTag.textContent = T.t(WORDS.earthTiny);
    astTag.textContent = T.t(WORDS.asteroids);
    kuiperTag.textContent = T.t(WORDS.kuiper);
    S.lastHud = '';
  }
  updateTagWords();
  document.addEventListener('langchange', updateTagWords);

  function picture(key) {
    const file = key === 'earth' ? 'earth_day.jpg' : key === 'sun' ? 'sun.jpg' : PLANETS.find(p => p[0] === key)[1];
    const ring = key === 'saturn' ? `<div class="sring"></div>` : '';
    return `<div class="ballwrap">${ring}<div class="ball ${key}" style="background-image:url(assets/${file})"></div></div>`;
  }

  const tmp = new THREE.Vector3(), lookV = new THREE.Vector3(), camV = new THREE.Vector3();
  const order = bodies.map(b => b.key);
  const smooth = t => t * t * (3 - 2 * t);
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerp3 = (a, b, k, out) => out.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k));

  // Real-scale positions along -X to the left of the colossal Sun (so Earth is a tiny blue marble next to the Sun's limb!)
  const REAL_X = [-0.7, -1.6, -2.55, -3.55, -5.8, -8.2, -10.5, -12.6];
  const P_REAL = new THREE.Vector3(-1.4, 0.55, 8.2), L_REAL = new THREE.Vector3(-0.3, 0, 0);
  const P_MID = new THREE.Vector3(-4.2, 4.4, 15.2), L_MID = new THREE.Vector3(-3.2, 0, 0);
  const P_MODEL = CAM.clone(), L_MODEL = new THREE.Vector3(0, 0, 0);

  function updateHud(sp) {
    // Sun shrinks logarithmically from 100% -> 0.1% (1,000x smaller) across sp 0..0.55
    const sK = Math.max(0, Math.min(1, sp / 0.55));
    const sunPct = Math.pow(10, 2 - 3 * sK); // 100 -> 0.1
    // Distances compress logarithmically from 100% -> 0.1% across sp 0.45..1.0
    const dK = Math.max(0, Math.min(1, (sp - 0.45) / 0.55));
    const distPct = Math.pow(10, 2 - 3 * dK);

    let msgKey = 'model';
    if (sp < 0.08) msgKey = 'real';
    else if (sp < 0.52) msgKey = 'shrink';
    else if (sp < 0.94) msgKey = 'closer';

    const key = `${T.lang}|${msgKey}|${fmtPct(sunPct)}|${fmtPct(distPct)}`;
    if (key === S.lastHud) return;
    S.lastHud = key;
    scMsg.textContent = T.t(WORDS[msgKey]);
    scStats.innerHTML = `${T.t(WORDS.sunLbl)} <b>${fmtPct(sunPct)}</b> &middot; ${T.t(WORDS.distLbl)} <b>${fmtPct(distPct)}</b>`;
  }

  const level = {
    scene, camera, S, bodies,
    choose(key) {
      const b = byKey[key]; if (!b) return;
      S.chosen = key; T.beep(784, 110);
      const scr = project(b.obj.getWorldPosition(tmp), camera);
      const d = BODIES[key];
      Card.show({ title: d.name, kid: d.kid, more: d.more, pic: picture(key), side: scr.x > 900 ? 'left' : 'right', cls: 'planet',
        onClose: () => { if (S.chosen === key) S.chosen = null; } });
    },
    scroll(dy) {
      if (S.fly) return null;
      const step = Math.sign(dy) * Math.min(0.085, Math.max(0.015, Math.abs(dy) / 1800));
      if (step > 0 && S.scaleTarget >= 1.34) {
        S.overIn += Math.abs(dy);
        if (S.overIn >= 70) { S.overIn = 0; return 'in'; }
        return null;
      }
      if (step < 0 && S.scaleTarget <= 0.005) {
        S.overOut += Math.abs(dy);
        if (S.overOut >= 70) { S.overOut = 0; return 'out'; }
        return null;
      }
      S.overIn = 0; S.overOut = 0;
      S.scaleTarget = Math.max(0, Math.min(1.35, S.scaleTarget + step));
      return null;
    },
    wheel(dir) {
      return this.scroll(dir * 120);
    },
    key(e) {
      if (e.key === 'ArrowDown') { this.scroll(120); return; }
      if (e.key === 'ArrowUp') { this.scroll(-120); return; }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (S.scalePos < 0.85) return;
      const i = S.chosen ? order.indexOf(S.chosen) : -1;
      const j = e.key === 'ArrowRight' ? (i + 1) % order.length : (i <= 0 ? order.length - 1 : i - 1);
      level.choose(order[j]);
    },
    update(dt, now) {
      const idle = now - ctx.lastInput > 10000, hov = T.hovered && T.hovered.classList.contains('body');
      const want = S.chosen || hov || idle || S.scalePos < 0.75 ? 0 : 1;
      S.speed += (want - S.speed) * Math.min(1, dt * 3);
      S.time += dt * S.speed;

      if (S.fly) S.fly(now);
      else S.scalePos += (S.scaleTarget - S.scalePos) * (1 - Math.exp(-dt * 7.5));

      const sp = S.scalePos;
      const p1 = smooth(Math.max(0, Math.min(1, sp / 0.5)));        // 0 -> 0.5: Sun shrinks 1000x
      const p2 = smooth(Math.max(0, Math.min(1, (sp - 0.5) / 0.5)));// 0.5 -> 1.0: planets & belts pull into model
      const zExtra = Math.max(0, sp - 1.0) / 0.35;                  // 1.0 -> 1.35: zoom in toward Earth

      sunMat.uniforms.t.value = now / 1000;
      rays.forEach((r, i) => r.material.rotation = i * Math.PI / 3 + now / 14000);
      sun.rotation.y += dt * 0.02;
      asteroidBelt.rotation.y += dt * 0.012 * (0.2 + 0.8 * S.speed);
      kuiperBelt.rotation.y += dt * 0.004 * (0.2 + 0.8 * S.speed);

      // Sun: starts colossal (scale 4.4) on the right (x=+5.0), shrinks smoothly down to model scale 1.0 at origin (0,0,0)
      const sunX = lerp(5.0, 0.0, smooth(Math.max(0, Math.min(1, sp / 0.7))));
      const sunBaseScale = lerp(4.4, 1.0, p1);
      sunGroup.position.set(sunX, 0, 0);
      light.position.set(sunX, 0, 0);

      // Belts & orbits fade in as we move into the model (sp 0.45..0.95)
      const modelVis = smooth(Math.max(0, Math.min(1, (sp - 0.45) / 0.45)));
      orbits.material.opacity = 0.45 * modelVis;
      asteroidBelt.material.opacity = 0.82 * modelVis;
      kuiperBelt.material.opacity = 0.55 * modelVis;

      // Update planets: tiny aligned true-scale perspective -> full model orbits
      for (let idx = 0; idx < bodies.length; idx++) {
        const b = bodies[idx];
        if (b.orbit) {
          const orbA = b.a0 + S.time / b.period * Math.PI * 2;
          const ox = Math.cos(orbA) * b.orbit, oz = -Math.sin(orbA) * b.orbit;
          const rx = REAL_X[idx - 1], rz = 0;
          b.obj.position.set(lerp(rx, ox, p2), 0, lerp(rz, oz, p2));
          b.mesh.rotation.y += dt * 0.3 * (0.25 + 0.75 * S.speed);
          if (b.moon) { const m = S.time * 0.9; b.moon.position.set(Math.cos(m) * 0.75, 0.05, -Math.sin(m) * 0.75); }
          const baseScale = lerp(0.24, 1.0, p2);
          const g = S.chosen === b.key ? 2.4 : baseScale;
          b.grow += (g - b.grow) * Math.min(1, dt * 7);
          b.obj.scale.setScalar(b.grow);
        } else {
          const g = S.chosen === 'sun' ? 1.35 : sunBaseScale;
          b.grow += (g - b.grow) * Math.min(1, dt * 8);
          b.obj.scale.setScalar(b.grow);
        }
      }

      // Camera choreography driven continuously by scalePos!
      if (!S.fly) {
        if (sp <= 0.5) {
          lerp3(P_REAL, P_MID, p1, camV);
          lerp3(L_REAL, L_MID, p1, lookV);
        } else if (sp <= 1.0) {
          lerp3(P_MID, P_MODEL, p2, camV);
          lerp3(L_MID, L_MODEL, p2, lookV);
        } else {
          const zFac = lerp(1.0, 0.62, smooth(zExtra));
          camV.copy(P_MODEL).multiplyScalar(zFac);
          lookV.copy(L_MODEL);
        }
        camera.position.copy(camV);
        camera.lookAt(lookV);
      }
      camera.updateMatrixWorld();

      // Interactive hit boxes active once compressed into the model (sp >= 0.85)
      const interactive = !S.fly && sp >= 0.85;
      for (const b of bodies) {
        const w = b.obj.getWorldPosition(tmp), c = project(w, camera);
        const dist = camera.position.distanceTo(w), px = b.r * b.grow / dist * 540 / Math.tan(20 * Math.PI / 180) * 2;
        const size = Math.max(220, Math.min(520, px * (b.key === 'sun' ? 1.1 : 1.3)));
        place(b.hit, c.x, c.y, size, size, interactive && c.z < 1 && c.x > -100 && c.x < 2020 && c.y > 60 && c.y < 1020);
        b.hit.style.zIndex = b.key === 'sun' ? '2000' : String(1000 - Math.round(dist * 10));
      }

      // Milestone floating labels (Earth callout at real scale; Asteroid Belt & Kuiper Belt in model)
      const eProj = project(byKey.earth.obj.getWorldPosition(tmp), camera);
      earthTag.style.left = eProj.x + 'px'; earthTag.style.top = (eProj.y - 44) + 'px';
      earthTag.style.opacity = (!S.fly && sp < 0.35 && eProj.z < 1) ? String((1 - sp / 0.35).toFixed(2)) : '0';

      const aProj = project(tmp.set(0, 0, 7.0), camera);
      astTag.style.left = aProj.x + 'px'; astTag.style.top = aProj.y + 'px';
      astTag.style.opacity = (!S.fly && sp > 0.88 && !Card.open) ? '0.85' : '0';

      const kProj = project(tmp.set(0, 0, 13.7), camera);
      kuiperTag.style.left = kProj.x + 'px'; kuiperTag.style.top = kProj.y + 'px';
      kuiperTag.style.opacity = (!S.fly && sp > 0.88 && !Card.open) ? '0.75' : '0';

      updateHud(sp);

      return !!(S.fly || S.speed > 0.01 || Math.abs(S.scalePos - S.scaleTarget) > 0.001 || bodies.some(b => Math.abs(b.grow - (b.key === 'sun' ? (S.chosen === 'sun' ? 1.35 : sunBaseScale) : (S.chosen === b.key ? 2.4 : lerp(0.24, 1.0, p2)))) > 0.005));
    },
    leave(dir) {
      const t0 = performance.now(), e = byKey.earth.obj.position.clone(), startPos = camera.position.clone();
      S.fly = now => {
        const k = Math.min(1, (now - t0) / 520), q = k * k;
        if (dir > 0) {
          camera.position.lerpVectors(startPos, e.clone().add(new THREE.Vector3(0, 1.2, 2.2)), q);
          camera.lookAt(e);
        } else {
          camera.position.lerpVectors(startPos, new THREE.Vector3(5.0, 0.3, 10.0), q);
          camera.lookAt(5.0, 0, 0);
        }
      };
    },
    dispose() {
      document.removeEventListener('langchange', updateTagWords);
      scaleBar.classList.remove('on');
    },
  };

  if (!ctx.gl) fallback(level);
  window.atlasSolar = level;
  return level;
}

function fallback(level) {
  const still = document.getElementById('still');
  const file = k => k === 'earth' ? 'earth_day.jpg' : k === 'sun' ? 'sun.jpg' : PLANETS.find(p => p[0] === k)[1];
  still.innerHTML = `<div class="still-row">${['sun', ...PLANETS.map(p => p[0])].map(k => `<div class="still-btn" data-dwell="1300" data-b="${k}"><div class="ball" style="background-image:url(assets/${file(k)})"></div><b></b></div>`).join('')}</div>`;
  const nm = () => still.querySelectorAll('.still-btn').forEach(b => b.querySelector('b').textContent = T.t(BODIES[b.dataset.b].name));
  nm(); document.addEventListener('langchange', nm);
}

register('solar', makeSolar);
