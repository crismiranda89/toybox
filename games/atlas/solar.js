// Atlas solar system level (spec §1.2, §4, §7): the Sun as hero (animated noise over the CC-BY map + additive corona and
// ray sprites, no bloom pass), 8 planets on slow orbits (not to scale), Saturn's ring. Dwell (or click) on the Sun or a
// planet: it grows and a card opens (picture, name, kid line read aloud, a grown-up line). Hit boxes ≥ 220 px.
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
const ZOOM = [1.3, 1.0, 0.78, 0.62];   // camera distance factors; past the last one → into the Earth
const START = 1;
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

function ringGeometry(inner, outer) {   // RingGeometry with UVs running inner → outer (the ring map is a radial strip)
  const g = new THREE.RingGeometry(inner, outer, 96, 1), pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5); }
  return g;
}

function makeSolar(ctx, opts) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 400);
  const S = { zi: START, zoom: opts.from === -1 ? 0.35 : ZOOM[START], time: 0, speed: 1, chosen: null, fly: null, camPos: null, lookAt: null, align: 0 };
  const useIntro = opts.from === 1 || ctx.Q.get('intro') === '1';
  if (useIntro) S.align = 1;
  scene.add(stars(1600, 150));

  // the Sun: shader sphere + additive glow sprites (corona + slow rays)
  const sunMat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex('sun.jpg', false) }, t: { value: 0 } }, vertexShader: SUN_VS, fragmentShader: SUN_FS });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_R, 64, 48), sunMat);
  const sunGroup = new THREE.Group(); sunGroup.add(sun); scene.add(sunGroup);
  const glow = (a, b) => new THREE.SpriteMaterial({ map: glowTex(a, b), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const corona = [[4.6, 'rgba(255,210,120,0.95)', 'rgba(255,130,30,0.35)'], [7.5, 'rgba(255,170,70,0.45)', 'rgba(255,90,10,0.10)'], [12, 'rgba(255,140,50,0.18)', 'rgba(255,60,0,0.03)']]
    .map(([s, a, b]) => { const sp = new THREE.Sprite(glow(a, b)); sp.scale.set(s, s, 1); sunGroup.add(sp); return sp; });
  const rays = [0, 1, 2].map(i => { const sp = new THREE.Sprite(glow('rgba(255,200,120,0.30)', 'rgba(255,120,40,0.06)')); sp.material.rotation = i * Math.PI / 3; sp.scale.set(11, 0.9, 1); sunGroup.add(sp); return sp; });
  sun.renderOrder = 1;   // the sphere over its own glow
  const light = new THREE.PointLight(0xfff1dd, 3.2, 0, 0); scene.add(light, new THREE.AmbientLight(0xffffff, 0.3));

  // orbits: one LineSegments for all eight (1 draw call)
  const op = [];
  for (const p of PLANETS) for (let i = 0; i < 128; i++) { const a = i / 128 * Math.PI * 2, b = (i + 1) / 128 * Math.PI * 2; op.push(new THREE.Vector3(Math.cos(a) * p[3], 0, Math.sin(a) * p[3]), new THREE.Vector3(Math.cos(b) * p[3], 0, Math.sin(b) * p[3])); }
  const orbits = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(op), new THREE.LineBasicMaterial({ color: 0x5c6b8a, transparent: true, opacity: 0.45, depthWrite: false }));
  scene.add(orbits);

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

  // hit boxes: round; the Sun's sits on top (a planet passing in front of it is reached when it moves on, or by D-pad)
  for (const b of bodies) b.hit = makeHit({ cls: 'body ' + b.key, data: { b: b.key }, onChoose: () => level.choose(b.key) });
  
  function picture(key) {
    const file = key === 'earth' ? 'earth_day.jpg' : key === 'sun' ? 'sun.jpg' : PLANETS.find(p => p[0] === key)[1];
    const ring = key === 'saturn' ? `<div class="sring"></div>` : '';
    return `<div class="ballwrap">${ring}<div class="ball ${key}" style="background-image:url(assets/${file})"></div></div>`;
  }
  const tmp = new THREE.Vector3(), camDir = new THREE.Vector3(), lookTmp = new THREE.Vector3();
  const order = bodies.map(b => b.key);
  const smooth = t => t * t * (3 - 2 * t);
  const lerp3 = (a, b, k, out) => out.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);

  // Align angles: all 8 planets lined up cleanly to the LEFT (-X) of the colossal Sun with zero overlap
  const ALIGN_A = [3.16, 3.14, 3.12, 3.10, 3.06, 3.22, 3.04, 3.20];
  const P0 = new THREE.Vector3(0, 0.3, 4.3), L0 = new THREE.Vector3(0, 0, 0);           // Giant Sun hero (matches end of cosmos)
  const P1 = new THREE.Vector3(-5.8, 2.3, 14.4), L1 = new THREE.Vector3(-5.4, -0.1, 0); // Colossal Sun on right edge, all 8 planets cleanly aligned left!
  const P2 = CAM.clone().multiplyScalar(ZOOM[START]), L2 = new THREE.Vector3(0, 0, 0);  // Interactive Solar System overview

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
    wheel(dir) {
      if (S.fly) return null;
      if (dir > 0) { if (S.zi === ZOOM.length - 1) return 'in'; S.zi++; return null; }
      if (S.zi === 0) return 'out';
      S.zi--; return null;
    },
    key(e) {   // D-pad walks the Sun and planets
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const i = S.chosen ? order.indexOf(S.chosen) : -1;
      const j = e.key === 'ArrowRight' ? (i + 1) % order.length : (i <= 0 ? order.length - 1 : i - 1);
      level.choose(order[j]);
    },
    update(dt, now) {
      // orbits run while someone is here; they rest while a planet is hovered or chosen, and after 10 s of stillness
      const idle = now - ctx.lastInput > 10000, hov = T.hovered && T.hovered.classList.contains('body');
      const want = S.chosen || hov || idle ? 0 : 1;
      S.speed += (want - S.speed) * Math.min(1, dt * 3);
      S.time += dt * S.speed;
      sunMat.uniforms.t.value = now / 1000;
      rays.forEach((r, i) => r.material.rotation = i * Math.PI / 3 + now / 14000);
      sun.rotation.y += dt * 0.02;
      for (let idx = 0; idx < bodies.length; idx++) {
        const b = bodies[idx];
        if (b.orbit) {
          const orbA = b.a0 + S.time / b.period * Math.PI * 2;
          // Blend from aligned perspective line (S.align=1) into live orbits (S.align=0)
          const alignA = ALIGN_A[idx - 1] ?? Math.PI;
          const a = S.align > 0.001 ? orbA + (alignA - orbA) * S.align : orbA;
          b.obj.position.set(Math.cos(a) * b.orbit, 0, -Math.sin(a) * b.orbit);
          b.mesh.rotation.y += dt * 0.3 * S.speed;
          if (b.moon) { const m = S.time * 0.9; b.moon.position.set(Math.cos(m) * 0.75, 0.05, -Math.sin(m) * 0.75); }
        }
        const baseG = b.key === 'sun' ? (1 + 0.55 * S.align) : 1;
        const g = S.chosen === b.key ? (b.key === 'sun' ? 1.35 : 2.4) : baseG;
        b.grow += (g - b.grow) * Math.min(1, dt * 6);
        b.obj.scale.setScalar(b.grow);
      }
      if (S.fly) S.fly(now); else S.zoom += (ZOOM[S.zi] - S.zoom) * (1 - Math.exp(-dt * 5));
      if (S.camPos && S.lookAt) {
        camera.position.copy(S.camPos);
        camera.lookAt(S.lookAt);
      } else {
        camera.up.set(0, 1, 0);
        camera.position.copy(CAM).multiplyScalar(S.zoom);
        if (S.target) camera.position.add(S.target);
        camera.lookAt(S.target || tmp.set(0, 0, 0));
      }
      camera.updateMatrixWorld();
      // hit boxes follow (≥ 220 px), hidden when off screen
      camDir.copy(camera.position);
      for (const b of bodies) {
        const w = b.obj.getWorldPosition(tmp), c = project(w, camera);
        const dist = camera.position.distanceTo(w), px = b.r * b.grow / dist * 540 / Math.tan(20 * Math.PI / 180) * 2;
        const size = Math.max(220, Math.min(520, px * (b.key === 'sun' ? 1.1 : 1.3)));
        place(b.hit, c.x, c.y, size, size, c.z < 1 && c.x > -100 && c.x < 2020 && c.y > 120 && c.y < 1180 && !S.fly);
        b.hit.style.zIndex = b.key === 'sun' ? '2000' : String(1000 - Math.round(dist * 10));
      }
      return !!(S.fly || S.speed > 0.01 || Math.abs(S.zoom - ZOOM[S.zi]) > 0.002 || bodies.some(b => Math.abs(b.grow - (S.chosen === b.key ? (b.key === 'sun' ? 1.35 : 2.4) : 1)) > 0.003));
    },
    leave(dir) {   // into the Earth: fly to it; out to the cosmos: zoom right back to the giant Sun
      const z0 = S.zoom, t0 = performance.now(), e = byKey.earth.obj.position.clone();
      const startPos = camera.position.clone(), startLook = S.lookAt ? S.lookAt.clone() : new THREE.Vector3(0, 0, 0);
      S.fly = now => {
        const k = Math.min(1, (now - t0) / 560), q = k * k;
        if (dir > 0) { S.camPos = null; S.lookAt = null; S.target = e.clone().multiplyScalar(q); S.zoom = z0 + (0.06 - z0) * q; }
        else { S.camPos = lerp3(startPos, P0, q, new THREE.Vector3()); S.lookAt = lerp3(startLook, L0, q, lookTmp); orbits.material.opacity = 0.45 * (1 - q); }
      };
    },
  };
  if (useIntro) {
    // Cinematic Sun-scale reveal (3.2 s): giant Sun tilts & sweeps to the right edge -> tiny aligned planets appear -> rise into Solar System!
    const t0 = performance.now(), curCam = P0.clone(), curLook = L0.clone();
    S.camPos = curCam; S.lookAt = curLook; orbits.material.opacity = 0;
    S.fly = now => {
      const k = Math.min(1, (now - t0) / 3200);
      if (k < 0.56) {
        const p = smooth(k / 0.56);
        lerp3(P0, P1, p, curCam);
        lerp3(L0, L1, p, curLook);
        // Subtle cinematic tilt as the giant Sun sweeps right
        const roll = Math.sin(p * Math.PI) * 0.14;
        camera.up.set(Math.sin(roll), Math.cos(roll), 0);
        S.align = 1;
        orbits.material.opacity = 0.12 * p;
      } else {
        const p = smooth((k - 0.56) / 0.44);
        lerp3(P1, P2, p, curCam);
        lerp3(L1, L2, p, curLook);
        camera.up.set(0, 1, 0);
        S.align = 1 - p;
        orbits.material.opacity = 0.12 + 0.33 * p;
      }
      if (k >= 1) { S.fly = null; S.camPos = null; S.lookAt = null; S.align = 0; camera.up.set(0, 1, 0); orbits.material.opacity = 0.45; }
    };
  } else if (opts.from) {
    const z0 = S.zoom, t0 = performance.now();
    S.fly = now => { const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3); S.zoom = z0 + (ZOOM[S.zi] - z0) * e; if (k >= 1) S.fly = null; };
  }
  if (!ctx.gl) fallback(level);
  window.atlasSolar = level;
  return level;
}

// No WebGL: the Sun and planets as a row of pictures; the same cards.
function fallback(level) {
  const still = document.getElementById('still');
  const file = k => k === 'sun' ? 'sun.jpg' : k === 'earth' ? 'earth_day.jpg' : PLANETS.find(p => p[0] === k)[1];
  still.innerHTML = `<div class="still-row">${['sun', ...PLANETS.map(p => p[0])].map(k => `<div class="still-btn" data-dwell="1300" data-b="${k}"><div class="ball" style="background-image:url(assets/${file(k)})"></div><b></b></div>`).join('')}</div>`;
  const nm = () => still.querySelectorAll('.still-btn').forEach(b => b.querySelector('b').textContent = T.t(BODIES[b.dataset.b].name));
  nm(); document.addEventListener('langchange', nm);
  still.querySelectorAll('.still-btn').forEach(b => b.addEventListener('choose', () => level.choose(b.dataset.b)));
}

register('solar', makeSolar);
