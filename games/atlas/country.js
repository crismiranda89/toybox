// Atlas country level (spec §1.4, §7): choosing Portugal, Mexico or Japan flies the globe down, the country glows, a card shows
// the proper flag, spoken name and kid facts. When approved family photos exist for that country (via Jarvis /api/atlas/family),
// they replace the generic cartoon landmarks right on the map pins; otherwise curated landmarks are shown as fallback.
// Continuing to scroll forward in Country view smoothly zooms straight into each picture/landmark!
import { ctx, makeHit, place, project, Card, tween } from './core.js';
import { COUNTRIES } from './content.js';
import { FLAGS } from './flags.js';
import { ICONS } from './landmarks.js';
import { thumb, photo, credit, say, hush } from './places.js';
import { attachEurope } from './europe.js';

const T = ctx.T;
const VIEW = { pt: { lon: -8.0, lat: 39.7, dist: 1.33 }, mx: { lon: -95.0, lat: 20.5, dist: 1.55 }, jp: { lon: 137.2, lat: 35.6, dist: 1.4 } };
const OFF_X = -330;   // the country sits right of centre; its card is on the left

// Family layer hook (A6): Jarvis' /api/atlas/family fills `places` at home only; the public repo holds no family data.
export const family = { places: [], base: '', forCountry: () => [], photoUrl: () => '', photosFor: null, openPlace: null, onLoaded: null, onMode: null };
window.AtlasFamily = family;

export function countryCard(c) {
  const d = COUNTRIES[c];
  return {
    title: d.name,
    kid: d.kid,
    pic: `<div class="flagpic">${FLAGS[c]}</div>`,
    side: 'left',
    cls: 'country',
    facts: d.facts.map(f => ({ icon: ICONS[f.icon], text: f.text })),
    say: () => say(c, [d.name, d.kid, ...d.facts.map(f => f.text)].map(T.t).join('. ')),
    onClose: hush,
  };
}

// k: the earth level's insides { level, S, camera, globe, ll, yawFor, DIST }
export function attachCountry(k) {
  const { level, S, camera, globe, ll, yawFor, DIST } = k;
  let tiles = [], leaders = null, cancel = null, focusIdx = -1;
  S.offX = 0; S.cDist = DIST[2];

  function flyTo(yaw, pitch, dist, offX, ms, done) {
    cancel?.();
    const y0 = S.yaw, p0 = S.pitch, d0 = S.dist, o0 = S.offX;
    const dy = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0));
    S.fly = () => {};
    cancel = tween(ms, e => {
      S.yaw = y0 + dy * e;
      S.pitch = p0 + (pitch - p0) * e;
      S.dist = d0 + (dist - d0) * e;
      S.offX = o0 + (offX - o0) * e;
    }, () => { S.fly = null; cancel = null; done?.(); });
  }
  const europe = attachEurope(k, flyTo);
  const view = c => [yawFor(VIEW[c].lon), VIEW[c].lat * Math.PI / 180, VIEW[c].dist, OFF_X];

  function makeTiles(c) {
    clearTiles(); if (!COUNTRIES[c]) return;   // Europe has no tiles
    leaders = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    leaders.id = 'leaders'; leaders.setAttribute('viewBox', '0 0 1920 1080');
    document.getElementById('hits').appendChild(leaders);

    const famPlaces = family.forCountry ? family.forCountry(c) : [];
    if (famPlaces.length > 0) {
      // Replace generic landmarks with the user's real family pictures pinned to their places!
      const offsets = [[-220, -140], [230, -120], [-210, 150], [240, 140], [0, -210], [0, 210]];
      tiles = famPlaces.map((p, idx) => {
        const off = offsets[idx % offsets.length];
        const lon = p.lon !== null ? p.lon : VIEW[c].lon;
        const lat = p.lat !== null ? p.lat : VIEW[c].lat;
        const el = makeHit({
          cls: 'landmark fam-tile',
          edge: true,
          dwell: 1300,
          data: { place: p.id },
          html: `<div class="lm"><img alt="" src="${family.photosFor ? family.photosFor(p)[0] : family.photoUrl(p.photos[0])}" style="width:100%;height:100%;object-fit:cover;display:block"></div>`,
          onChoose: () => openTile(c, idx),
        });
        el.setAttribute('aria-label', p.label);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('r', '9'); leaders.append(line, dot);
        return { kind: 'family', el, p, lon, lat, dx: off[0], dy: off[1], line, dot };
      });
    } else {
      // Fallback: curated country landmarks when no family pictures are present for this country
      tiles = COUNTRIES[c].landmarks.map((lm, idx) => {
        const el = makeHit({
          cls: 'landmark',
          edge: true,
          dwell: 1300,
          data: { lm: lm.id },
          html: `<div class="lm">${thumb(lm.id)}</div>`,
          onChoose: () => openTile(c, idx),
        });
        el.setAttribute('aria-label', T.t(lm.name));   // the name is only shown once the picture is opened
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('r', '9'); leaders.append(line, dot);
        return { kind: 'landmark', el, lm, lon: lm.lon, lat: lm.lat, dx: lm.dx, dy: lm.dy, line, dot };
      });
    }
  }

  function clearTiles() {
    tiles.forEach(t => t.el.remove());
    tiles = [];
    leaders?.remove();
    leaders = null;
    focusIdx = -1;
  }

  function names() {
    tiles.forEach(t => {
      if (t.kind === 'landmark') t.el.setAttribute('aria-label', T.t(t.lm.name));
    });
  }
  document.addEventListener('langchange', names);

  function closeFocus(c) {
    focusIdx = -1;
    tiles.forEach(t => t.el.classList.remove('dim'));
    if (S.mode === 'country') {
      flyTo(...view(c), 900);
      setTimeout(() => { if (S.mode === 'country' && !Card.open) Card.show({ ...countryCard(c), speak: false }); }, 0);
    }
  }

  function openTile(c, idx) {
    const t = tiles[idx];
    if (!t) return;
    focusIdx = idx;
    tiles.forEach((o, i) => o.el.classList.toggle('dim', i !== idx));
    flyTo(yawFor(t.lon), t.lat * Math.PI / 180, VIEW[c].dist - 0.14, OFF_X, 1000);
    const onClose = () => { if (focusIdx === idx) closeFocus(c); };
    if (t.kind === 'family' && family.openPlace) {
      family.openPlace(t.p, onClose);
    } else if (t.kind === 'landmark') {
      T.beep(880, 100);
      Card.show({ title: t.lm.name, kid: t.lm.line, more: credit(t.lm.id), pic: photo(t.lm.id), side: 'left', cls: 'photo',
        say: () => say(t.lm.id, `${T.t(t.lm.name)}. ${T.t(t.lm.line)}`), onClose: () => { hush(); onClose(); } });
    }
  }

  // Real life / Raptors / Neanderthals (at home on the Mac, tools/atlas-local.mjs): the tiles show the chosen version
  family.onMode = () => tiles.forEach(t => { if (t.kind === 'family') t.el.querySelector('img').src = family.photosFor(t.p)[0]; });
  // If Jarvis family photos arrive while already viewing a country, seamlessly swap them in!
  family.onLoaded = () => {
    if (S.mode === 'country' && S.country && focusIdx < 0) makeTiles(S.country);
  };

  function enter(c, ms, done) {
    if (c === 'eu') { clearTiles(); return europe.enter(ms, done); }
    europe.leave();
    S.mode = 'country'; S.country = c; for (const n in S.lit) S.lit[n] = c === n ? 1 : 0; S.vYaw = S.vPitch = 0;
    Card.hide(); clearTiles();
    flyTo(...view(c), ms, () => { makeTiles(c); Card.show(countryCard(c)); done?.(); });
  }
  function exit(done) {
    europe.leave();
    S.mode = 'globe'; S.country = null; for (const n in S.lit) S.lit[n] = 0; focusIdx = -1;
    Card.hide(); clearTiles();
    flyTo(S.yaw, Math.max(-1.1, Math.min(1.1, S.pitch)), DIST[S.zi], 0, 1100, done);
  }

  // Scroll forward in Country view zooms smoothly into the pictures (or landmarks); scroll back steps out!
  level.countryWheel = dir => {
    const c = S.country;
    if (c === 'eu') return europe.wheel(dir);
    if (!c) return dir < 0 ? 'out' : null;
    if (dir > 0) {
      if (!tiles.length) return null;
      const next = focusIdx < 0 ? 0 : Math.min(tiles.length - 1, focusIdx + 1);
      if (next !== focusIdx) openTile(c, next);
      return null;
    }
    if (focusIdx > 0) { openTile(c, focusIdx - 1); return null; }
    if (focusIdx === 0) { Card.hide(); return null; }
    return 'out';
  };

  level.switchTo = (name, opts, done) => {
    if (name === 'country' && opts.c && (S.mode === 'globe' || S.country === 'eu')) { enter(opts.c, 1200, done); return true; }
    if (name === 'earth' && S.mode === 'country') { exit(done); return true; }
    return false;
  };
  level.enterCountry = enter;
  level.openPlace = p => { const i = tiles.findIndex(t => t.kind === 'family' && t.p === p); if (i >= 0 && S.country) openTile(S.country, i); return i >= 0; };
  level.afterUpdate = (dt, now, pa) => {
    if (S.offX) camera.setViewOffset(1920, 1080, S.offX, 0, 1920, 1080); else camera.clearViewOffset();
    europe.update(dt, pa.pt);
    if (!tiles.length) return;
    const show = !S.fly || focusIdx >= 0;
    for (const t of tiles) {
      const w = globe.localToWorld(ll(t.lon, t.lat)), a = project(w, camera);
      const x = Math.max(130, Math.min(1790, a.x + t.dx)), y = Math.max(250, Math.min(860, a.y + t.dy));
      place(t.el, x, y, 220, 220, show && !S.fly);
      t.line.setAttribute('x1', a.x); t.line.setAttribute('y1', a.y); t.line.setAttribute('x2', x); t.line.setAttribute('y2', y);
      t.dot.setAttribute('cx', a.x); t.dot.setAttribute('cy', a.y);
    }
    leaders.style.opacity = S.fly ? '0' : '1';
  };
  level.disposeCountry = () => {
    cancel?.(); clearTiles(); europe.dispose();
    document.removeEventListener('langchange', names);
    family.onLoaded = null; family.onMode = null;
    camera.clearViewOffset();
  };
}
