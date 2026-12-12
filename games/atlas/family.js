// Atlas family layer (A6, spec §6, TV side). At home only: one GET to Jarvis' /api/atlas/family (places the owner
// approved; Jarvis J1/J2, LAN-only, CORS only for the Toybox origin) with a short timeout. Any failure — away from home,
// GitHub Pages without the LAN, certificate refused, bad JSON — hides the layer and shows nothing.
// When approved places exist for a country (e.g. Portugal), country.js replaces generic landmarks with those real
// family photo pins so zooming in goes straight into the family pictures!
import { ctx, Card } from './core.js';
import { family } from './country.js';

const T = ctx.T;
const TIMEOUT_MS = 2500;
const JARVIS = 'https://192.168.68.200:8444';
const WORDS = { been: { pt: 'Já estivemos aqui!', en: "We've been here!" } };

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
function clean(data) {
  if (!data || data.ok !== true || !Array.isArray(data.places)) return [];
  return data.places.slice(0, 60).map(p => ({
    id: String(p.id || '').slice(0, 90),
    cc: String(p.cc || '').toLowerCase(),
    label: String(p.label || '').slice(0, 60),
    lat: typeof p.lat === 'number' && isFinite(p.lat) ? p.lat : null,
    lon: typeof p.lon === 'number' && isFinite(p.lon) ? p.lon : null,
    photos: (Array.isArray(p.photos) ? p.photos : []).map(String).filter(i => ID.test(i)).slice(0, 2),
  })).filter(p => p.cc && p.photos.length && p.label);
}

const photoUrl = id => (family.base || '') + '/api/atlas/photo/' + encodeURIComponent(id);

family.photoUrl = photoUrl;
family.forCountry = cc => family.places.filter(p => p.cc === cc);
family.openPlace = (p, onClose) => {
  T.beep(1046, 120);
  Card.show({
    title: { pt: p.label, en: p.label },
    kid: WORDS.been,
    side: 'left',
    cls: 'family',
    pic: `<div class="fam-photos">${p.photos.map(id => `<img alt="" src="${photoUrl(id)}">`).join('')}</div>`,
    onClose,
  });
};

async function load() {
  const b = base(); if (!b) return;
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(b + '/api/atlas/family', { signal: ac.signal, cache: 'no-store', mode: 'cors', credentials: 'omit' });
    if (!r.ok) return;
    family.places = clean(await r.json());
    family.base = b;
    family.onLoaded?.();
  } catch (e) { /* not at home: fallback cleanly to curated landmarks */ }
  finally { clearTimeout(timer); }
}

load();
