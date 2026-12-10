// Atlas galaxy level (spec §1.1, §3, §4): our spiral galaxy as ~30k additive points (fewer at the 0.75 quality step) with a
// warm core, and a glowing "you are here" spark on one arm. Pointer = gentle parallax tilt; dwell on the spark (or wheel
// down past the last step) = zoom into the solar system.
import { ctx, register, glowTex, makeHit, place, project, deeper } from './core.js';

const THREE = ctx.THREE, T = ctx.T;
const ZOOM = [1.0, 0.82, 0.66, 0.52];   // camera distance factors; past the last → the solar system
const CAM = new THREE.Vector3(0, 21, 27);
const HERE = { r: 10.2, arm: 0 };   // the Sun sits about half-way out, on an arm
const WORDS = { here: { pt: 'Estamos aqui!', en: 'We are here!' } };

function makeGalaxy(ctx, opts) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 300);
  const S = { zi: 0, zoom: opts.from === -1 ? 0.25 : ZOOM[0], tiltX: 0, tiltY: 0, spin: 1, fly: null };
  const g = new THREE.Group(); scene.add(g);

  // the spiral: two log arms + a puffy core, coloured warm in the middle and blue-white outside
  const N = ctx.quality < 1 ? 15000 : 30000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  let s = 777; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const armAngle = (r, arm) => Math.log(r + 1) * 2.6 + arm * Math.PI;
  for (let i = 0; i < N; i++) {
    const core = i < N * 0.18, arm = i % 2;
    const r = core ? Math.pow(rnd(), 1.6) * 3.2 : Math.pow(rnd(), 0.6) * 16 + 0.5;
    const a = core ? rnd() * Math.PI * 2 : armAngle(r, arm) + (rnd() - 0.5) * (1.7 / Math.sqrt(r)) * (0.4 + rnd());
    const sc = core ? 0.5 : 1.5;
    pos[i * 3] = Math.cos(a) * r + (rnd() - 0.5) * sc; pos[i * 3 + 1] = (rnd() - 0.5) * (core ? 1.4 : 1.2 / (1 + r * 0.3)); pos[i * 3 + 2] = Math.sin(a) * r + (rnd() - 0.5) * sc;
    const warm = Math.max(0, 1 - r / 6), b = 0.55 + rnd() * 0.45;
    col[i * 3] = b * (0.6 + 0.4 * warm); col[i * 3 + 1] = b * (0.62 + 0.2 * warm); col[i * 3 + 2] = b * (1 - 0.55 * warm);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.2, map: glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,0.3)', 64), vertexColors: true,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  g.add(pts);
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,225,170,0.9)', 'rgba(255,170,80,0.25)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  coreGlow.scale.set(9, 9, 1); g.add(coreGlow);

  // "you are here": a bright spark on an arm + a DOM hit box with a label
  const ha = armAngle(HERE.r, HERE.arm), herePos = new THREE.Vector3(Math.cos(ha) * HERE.r, 0.1, Math.sin(ha) * HERE.r);
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,220,1)', 'rgba(255,220,90,0.55)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  spark.position.copy(herePos); g.add(spark);
  const hit = makeHit({ cls: 'here', dwell: 1300, html: `<span class="here-ring"></span><span class="tag"><b></b></span>`, onChoose: () => { T.beep(988, 120); deeper(); } });
  const label = () => hit.querySelector('b').textContent = T.t(WORDS.here);
  label(); document.addEventListener('langchange', label);

  const tmp = new THREE.Vector3();
  const level = {
    scene, camera, S,
    wheel(dir) {
      if (S.fly) return null;
      if (dir > 0) { if (S.zi === ZOOM.length - 1) return 'in'; S.zi++; return null; }
      if (S.zi > 0) S.zi--;
      return null;   // the galaxy is the top: scroll up stays here
    },
    update(dt, now) {
      const idle = now - ctx.lastInput > 10000;
      S.spin += ((idle ? 0 : 1) - S.spin) * Math.min(1, dt * 2);
      g.rotation.y += dt * 0.025 * S.spin;
      // parallax: the pointer tilts the view a little
      const p = ctx.pointer, tx = p.x >= 0 ? (p.x / 1920 - 0.5) : 0, ty = p.y >= 0 ? (p.y / 1080 - 0.5) : 0;
      S.tiltX += (tx - S.tiltX) * Math.min(1, dt * 2); S.tiltY += (ty - S.tiltY) * Math.min(1, dt * 2);
      spark.scale.setScalar(1.6 + 0.35 * Math.sin(now / 300));
      if (S.fly) S.fly(now); else S.zoom += (ZOOM[S.zi] - S.zoom) * (1 - Math.exp(-dt * 5));
      // zooming in leans the view towards the spark
      const lean = (1 - S.zoom) * 1.6, wHere = g.localToWorld(tmp.copy(herePos));
      const target = wHere.clone().multiplyScalar(Math.min(1, lean));
      camera.position.copy(CAM).multiplyScalar(S.zoom).add(target).add(new THREE.Vector3(S.tiltX * 4, -S.tiltY * 3, 0));
      camera.lookAt(target); camera.updateMatrixWorld();
      const c = project(g.localToWorld(tmp.copy(herePos)), camera);
      place(hit, c.x, c.y, 240, 240, !S.fly && c.z < 1);
      return !!(S.fly || S.spin > 0.01 || Math.abs(S.zoom - ZOOM[S.zi]) > 0.002 || Math.abs(S.tiltX - tx) + Math.abs(S.tiltY - ty) > 0.002);
    },
    leave(dir) {   // into the solar system: dive at the spark
      const z0 = S.zoom, t0 = performance.now();
      S.fly = now => { const k = Math.min(1, (now - t0) / 560); S.zoom = z0 + (0.12 - z0) * k * k; };
    },
    qualityChanged() {},
    dispose() { document.removeEventListener('langchange', label); },
  };
  if (opts.from === -1) { const z0 = S.zoom, t0 = performance.now(); S.fly = now => { const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3); S.zoom = z0 + (ZOOM[0] - z0) * e; if (k >= 1) S.fly = null; }; }
  window.atlasGalaxy = level;
  return level;
}

register('galaxy', makeGalaxy);
