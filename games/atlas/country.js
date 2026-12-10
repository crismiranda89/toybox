// Atlas country level (spec §1.4, §7): choosing Portugal or Spain flies the globe down, the country glows, a card shows
// the hand-drawn flag, the spoken name and 3 kid facts (content.js). Landmark tiles (our own drawings) follow their
// places; dwell on one flies there and opens its card. The family layer (A6) plugs in through `family` below.
import { ctx, makeHit, place, project, Card, tween } from './core.js';
import { COUNTRIES } from './content.js';
import { FLAGS } from './flags.js';
import { PICS, ICONS } from './landmarks.js';

const T = ctx.T;
const VIEW = { pt: { lon: -8.0, lat: 39.7, dist: 1.33 }, es: { lon: -3.4, lat: 40.0, dist: 1.5 } };
const OFF_X = -330;   // the country sits right of centre; its card is on the left

// Family layer hook (A6): Jarvis' /api/atlas/family fills `places` at home only; the public repo holds no family data.
// family.js (A6) sets family.render = (country, toScreen, show) => { … badges … } and family.clear; nothing here shows anything by itself.
export const family = { places: [], render: null };
window.AtlasFamily = family;

export function countryCard(c) {
  const d = COUNTRIES[c];
  return { title: d.name, kid: d.kid, pic: `<div class="flagpic">${FLAGS[c]}</div>`, side: 'left', cls: 'country',
    facts: d.facts.map(f => ({ icon: ICONS[f.icon], text: f.text })) };
}

// k: the earth level's insides { level, S, camera, globe, ll, yawFor, DIST }
export function attachCountry(k) {
  const { level, S, camera, globe, ll, yawFor, DIST } = k;
  let tiles = [], leaders = null, cancel = null, focusLm = null;
  S.offX = 0; S.cDist = DIST[2];

  function flyTo(yaw, pitch, dist, offX, ms, done) {
    cancel?.();
    const y0 = S.yaw, p0 = S.pitch, d0 = S.dist, o0 = S.offX;
    const dy = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0));   // the short way round
    S.fly = () => {};   // tweens drive the camera; the globe's own update stands still
    cancel = tween(ms, e => { S.yaw = y0 + dy * e; S.pitch = p0 + (pitch - p0) * e; S.dist = d0 + (dist - d0) * e; S.offX = o0 + (offX - o0) * e; },
      () => { S.fly = null; cancel = null; done?.(); });
  }
  const view = c => [yawFor(VIEW[c].lon), VIEW[c].lat * Math.PI / 180, VIEW[c].dist, OFF_X];

  function makeTiles(c) {
    clearTiles();
    leaders = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    leaders.id = 'leaders'; leaders.setAttribute('viewBox', '0 0 1920 1080');
    document.getElementById('hits').appendChild(leaders);
    tiles = COUNTRIES[c].landmarks.map(lm => {
      const el = makeHit({ cls: 'landmark', edge: true, dwell: 1300, data: { lm: lm.id },
        html: `<div class="lm">${PICS[lm.id]}</div><b></b>`, onChoose: () => openLandmark(c, lm) });
      el.querySelector('b').textContent = T.t(lm.name);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line'), dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '9'); leaders.append(line, dot);
      return { el, lm, line, dot };
    });
  }
  function clearTiles() { tiles.forEach(t => t.el.remove()); tiles = []; leaders?.remove(); leaders = null; family.clear?.(); }
  function names() { tiles.forEach(t => t.el.querySelector('b').textContent = T.t(t.lm.name)); }
  document.addEventListener('langchange', names);

  function openLandmark(c, lm) {
    focusLm = lm.id; T.beep(880, 100);
    tiles.forEach(t => t.el.classList.toggle('dim', t.lm.id !== lm.id));
    flyTo(yawFor(lm.lon), lm.lat * Math.PI / 180, VIEW[c].dist - 0.1, OFF_X, 1100);
    Card.show({ title: lm.name, kid: lm.line, pic: PICS[lm.id], side: 'left', cls: 'landmark',
      onClose: () => { if (focusLm !== lm.id) return; focusLm = null; tiles.forEach(t => t.el.classList.remove('dim')); if (S.mode === 'country') { flyTo(...view(c), 900); setTimeout(() => { if (S.mode === 'country' && !Card.open) Card.show({ ...countryCard(c), speak: false }); }, 0); } } });
  }

  function enter(c, ms, done) {
    S.mode = 'country'; S.country = c; S.lit.pt = c === 'pt' ? 1 : 0; S.lit.es = c === 'es' ? 1 : 0; S.vYaw = S.vPitch = 0;
    Card.hide(); clearTiles();
    flyTo(...view(c), ms, () => { makeTiles(c); Card.show(countryCard(c)); done?.(); });
  }
  function exit(done) {
    S.mode = 'globe'; S.country = null; S.lit.pt = S.lit.es = 0; focusLm = null;
    Card.hide(); clearTiles();
    flyTo(S.yaw, Math.max(-1.1, Math.min(1.1, S.pitch)), DIST[S.zi], 0, 1100, done);
  }

  level.switchTo = (name, opts, done) => {
    if (name === 'country' && opts.c && S.mode === 'globe') { enter(opts.c, 1200, done); return true; }
    if (name === 'earth' && S.mode === 'country') { exit(done); return true; }
    return false;
  };
  level.enterCountry = enter;
  // every frame (from the earth level's update): tiles + leader lines follow their places
  level.afterUpdate = () => {
    if (S.offX) camera.setViewOffset(1920, 1080, S.offX, 0, 1920, 1080); else camera.clearViewOffset();
    if (!tiles.length) return;
    const show = !S.fly || focusLm;
    for (const t of tiles) {
      const w = globe.localToWorld(ll(t.lm.lon, t.lm.lat)), a = project(w, camera);
      const x = Math.max(130, Math.min(1790, a.x + t.lm.dx)), y = Math.max(250, Math.min(960, a.y + t.lm.dy));
      place(t.el, x, y, 220, 220, show && !S.fly);
      t.line.setAttribute('x1', a.x); t.line.setAttribute('y1', a.y); t.line.setAttribute('x2', x); t.line.setAttribute('y2', y);
      t.dot.setAttribute('cx', a.x); t.dot.setAttribute('cy', a.y);
    }
    leaders.style.opacity = S.fly ? '0' : '1';
    family.render?.(S.country, lonlat => project(globe.localToWorld(ll(...lonlat)), camera), show && !S.fly);
  };
  level.disposeCountry = () => { cancel?.(); clearTiles(); document.removeEventListener('langchange', names); camera.clearViewOffset(); };
}
