// Atlas family layer (A6, spec §6, TV side). At home only: one GET to Jarvis' /api/atlas/family (places the owner
// approved; Jarvis J1/J2, LAN-only, CORS only for the Toybox origin) with a short timeout. Any failure — away from home,
// GitHub Pages without the LAN, certificate refused, bad JSON — hides the layer and shows nothing.
// Approved places in the country on screen get a "We've been here!" badge; dwell shows two of its photos big.
// This file holds no family data: names, places and photos only ever come from Jarvis at run time.
import { ctx, makeHit, place, Card } from './core.js';
import { family } from './country.js';

const T = ctx.T;
const TIMEOUT_MS = 2500;
const JARVIS = 'https://192.168.68.200:8444';   // the house server on the LAN (same address the A0 probe used)
const WORDS = { been: { pt: 'Já estivemos aqui!', en: "We've been here!" } };

// Where Jarvis is: the page itself when Jarvis serves Atlas (/atlas/), else the LAN address. ?jarvis= may point at a
// local or private address only (tests use a stub on 127.0.0.1), never at a public host.
function base() {
  const q = ctx.Q.get('jarvis');
  if (q) {
    try {
      const u = new URL(q);
      const priv = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(u.hostname);
      return priv && /^https?:$/.test(u.protocol) ? u.origin : null;
    } catch (e) { return null; }
  }
  if (location.pathname.startsWith('/atlas/')) return location.origin;
  return JARVIS;
}

const ID = /^[A-Za-z0-9-]{1,64}$/;
function clean(data) {   // keep only well-formed places of the v1 countries, at most two photos each
  if (!data || data.ok !== true || !Array.isArray(data.places)) return [];
  return data.places.slice(0, 60).map(p => ({
    id: String(p.id || '').slice(0, 90), cc: String(p.cc || '').toLowerCase(), label: String(p.label || '').slice(0, 60),
    lat: typeof p.lat === 'number' && isFinite(p.lat) ? p.lat : null, lon: typeof p.lon === 'number' && isFinite(p.lon) ? p.lon : null,
    photos: (Array.isArray(p.photos) ? p.photos : []).map(String).filter(i => ID.test(i)).slice(0, 2),
  })).filter(p => (p.cc === 'pt' || p.cc === 'es') && p.photos.length && p.label);
}

async function load() {
  const b = base(); if (!b) return;
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(b + '/api/atlas/family', { signal: ac.signal, cache: 'no-store', mode: 'cors', credentials: 'omit' });
    if (!r.ok) return;
    family.places = clean(await r.json());
    family.base = b;
  } catch (e) { /* not at home: no layer, no message */ }
  finally { clearTimeout(timer); }
}

const photoUrl = id => family.base + '/api/atlas/photo/' + encodeURIComponent(id);
let shown = null, badges = [];
function clear() { badges.forEach(b => b.el.remove()); badges = []; shown = null; }

function open(p) {
  T.beep(1046, 120);
  Card.show({ title: { pt: p.label, en: p.label }, kid: WORDS.been, side: 'left', cls: 'family',
    pic: `<div class="fam-photos">${p.photos.map(id => `<img alt="" src="${photoUrl(id)}">`).join('')}</div>` });
}

function build(country) {
  clear(); shown = country;
  const here = family.places.filter(p => p.cc === country);
  badges = here.map((p, i) => {
    const el = makeHit({ cls: 'family', edge: true, dwell: 1300, data: { place: p.id },
      html: `<span class="fam-badge"><img alt="" src="${photoUrl(p.photos[0])}"></span><span class="fam-tag"><b></b><small></small></span>`,
      onChoose: () => open(p) });
    el.querySelector('b').textContent = T.t(WORDS.been); el.querySelector('small').textContent = p.label;
    return { el, p, i };
  });
}
document.addEventListener('langchange', () => badges.forEach(b => b.el.querySelector('b').textContent = T.t(WORDS.been)));

family.clear = clear;
family.render = (country, toScreen, show = true) => {
  if (!family.places.length) return;
  if (shown !== country) build(country);
  let free = 0;   // places with no position line up on the right edge
  for (const b of badges) {
    let x, y;
    if (b.p.lat !== null && b.p.lon !== null) { const s = toScreen([b.p.lon, b.p.lat]); x = s.x; y = s.y - 40; }
    else { x = 1780; y = 260 + 240 * free++; }
    place(b.el, Math.max(130, Math.min(1790, x)), Math.max(250, Math.min(960, y)), 220, 220, show);
  }
};

load();
