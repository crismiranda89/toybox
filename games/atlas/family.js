// Atlas family layer (A6, spec §6, TV side). At home only: one GET to Jarvis' /api/atlas/family (places the owner
// approved; Jarvis J1/J2, LAN-only, CORS only for the Toybox origin) with a short timeout. Any failure — away from home,
// GitHub Pages without the LAN, certificate refused, bad JSON — hides the layer and shows nothing.
// When approved places exist for a country (e.g. Portugal), country.js replaces generic landmarks with those real
// family photo pins so zooming in goes straight into the family pictures!
import { ctx, Card } from './core.js';
import { family } from './country.js';

const T = ctx.T;
const TIMEOUT_MS = 2500;
const JARVIS_HTTPS = 'https://192.168.68.200:8444';
const JARVIS_TV_HTTP = 'http://192.168.68.200:8450';
const WORDS = { been: { pt: 'Já estivemos aqui!', en: "We've been here!" } };

function bases() {
  const q = ctx.Q.get('jarvis');
  if (q) {
    try {
      const u = new URL(q);
      const priv = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(u.hostname);
      return priv && /^https?:$/.test(u.protocol) ? [u.origin] : [];
    } catch (e) { return []; }
  }
  if (location.pathname.startsWith('/atlas/')) return [location.origin];
  // On plain HTTP (e.g. LG TV or local dev), try the TV plain-HTTP edge (:8450) as fallback after HTTPS (:8444)
  return location.protocol === 'http:' ? [JARVIS_TV_HTTP, JARVIS_HTTPS] : [JARVIS_HTTPS];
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
    photos: (Array.isArray(p.photos) ? p.photos : []).map(String).filter(i => ID.test(i)).slice(0, 12),   // Immich albums: up to 12 per place
  })).filter(p => p.cc && p.photos.length && p.label);
}

const photoUrl = id => (family.base || '') + '/api/atlas/photo/' + encodeURIComponent(id);

// #1215 versions of the pictures: 'real' (Jarvis), 'raptor' and 'neanderthal' (Nano Banana results, only from the local
// server tools/atlas-local.mjs on the Mac; the public site never has them). A place with no picture in a version keeps
// its real photos.
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
family.mode = 'real';
family.variants = null;   // label -> { raptor: [url], neanderthal: [url] }
family.photosFor = p => {
  const v = family.mode !== 'real' && family.variants?.[norm(p.label)]?.[family.mode];
  return v && v.length ? v.map(u => family.base + u) : p.photos.map(photoUrl);
};

family.photoUrl = photoUrl;
family.forCountry = cc => family.places.filter(p => p.cc === cc);
// #1215 gallery: one big photo at a time (up to 12), previous/next buttons, dots, Magic Remote left/right; a slow
// slideshow runs until the first manual step
const ARROW = d => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d < 0 ? 'M30 10 L16 24 L30 38' : 'M18 10 L32 24 L18 38'}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const G = { n: 0, i: 0, timer: 0, full: false };
const EXPAND = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 19V8h11M29 8h11v11M40 29v11H29M19 40H8V29" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CLOSE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 13l22 22M35 13L13 35" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>';
function galleryHtml(p, full) {
  const urls = family.photosFor(p), many = urls.length > 1;
  return `<div class="fam-gallery${many ? ' many' : ''}${full ? ' full' : ''}">
    ${urls.map((u, k) => `<img alt="" src="${u}" loading="${k < 2 ? 'eager' : 'lazy'}">`).join('')}
    ${full ? `<div class="fg-close" data-dwell="1000" aria-label="Close">${CLOSE}</div>`
      : `<div class="fg-zoom" data-dwell="1800" aria-label="Full screen"><span class="fg-expand">${EXPAND}</span></div>`}
    ${many ? `<div class="fg-btn fg-prev" data-dwell="900" aria-label="Previous">${ARROW(-1)}</div><div class="fg-btn fg-next" data-dwell="900" aria-label="Next">${ARROW(1)}</div>
    <div class="fg-dots">${urls.map(() => '<i></i>').join('')}</div>` : ''}</div>`;
}
function showPhoto() {   // the card's gallery and, when open, the full-screen one
  document.querySelectorAll('#card .fam-gallery, #famFull .fam-gallery').forEach(g => {
    g.querySelectorAll('img').forEach((im, k) => im.classList.toggle('on', k === G.i));
    g.querySelectorAll('.fg-dots i').forEach((d, k) => d.classList.toggle('on', k === G.i));
    g.querySelector('.fg-prev')?.addEventListener('choose', G.prev ||= () => step(-1, true));
    g.querySelector('.fg-next')?.addEventListener('choose', G.next ||= () => step(1, true));
    g.querySelector('.fg-zoom')?.addEventListener('choose', G.zoom ||= () => openFull());
    g.querySelector('.fg-close')?.addEventListener('choose', G.unzoom ||= () => closeFull());
  });
}
// full screen: the photo fills the screen; arrows, dots, left/right and the Real life / Raptors / Neanderthals bar stay
function openFull() {
  if (!G.place) return;
  clearInterval(G.timer); G.timer = 0;
  let f = document.getElementById('famFull');
  if (!f) { f = document.createElement('div'); f.id = 'famFull'; document.body.appendChild(f); }
  f.innerHTML = galleryHtml(G.place, true);
  G.full = true; document.body.classList.add('fam-full');
  showPhoto();
}
function closeFull() {
  if (!G.full) return;
  G.full = false; document.body.classList.remove('fam-full');
  const f = document.getElementById('famFull'); if (f) f.innerHTML = '';
}
function step(d, manual) {
  if (!G.n) return;
  if (manual) { clearInterval(G.timer); G.timer = 0; }
  G.i = (G.i + d + G.n) % G.n; showPhoto();
}
function stopGallery() { clearInterval(G.timer); G.timer = 0; G.n = 0; closeFull(); }
addEventListener('keydown', e => {   // before the level sees the arrows
  if (G.full && (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack' || e.keyCode === 461)) { e.preventDefault(); e.stopPropagation(); closeFull(); return; }
  if (!G.n || !(G.full || (Card.open && document.querySelector('#card .fam-gallery')))) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); step(e.key === 'ArrowLeft' ? -1 : 1, true); }
}, true);
document.addEventListener('langchange', () => setTimeout(showPhoto, 0));   // Card.render() rebuilt the picture

family.openPlace = (p, onClose) => {
  T.beep(1046, 120);
  stopGallery(); G.n = family.photosFor(p).length; G.i = 0; G.place = p; G.onClose = onClose;
  Card.show({
    title: { pt: p.label, en: p.label },
    kid: WORDS.been,
    side: 'left',
    cls: 'family',
    pic: galleryHtml(p),
    onClose: () => { stopGallery(); onClose?.(); },
  });
  showPhoto();
  if (G.n > 1) G.timer = setInterval(() => step(1, false), 4500);
};

async function load() {
  for (const b of bases()) {
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
    try {
      const r = await fetch(b + '/api/atlas/family', { signal: ac.signal, cache: 'no-store', mode: 'cors', credentials: 'omit' });
      if (!r.ok) continue;
      const places = clean(await r.json());
      if (places.length) {
        family.places = places;
        family.base = b;
        family.onLoaded?.();
        loadVariants(b);
        return;
      }
    } catch (e) { /* try next candidate or fallback cleanly to curated landmarks */ }
    finally { clearTimeout(timer); }
  }
}

// from Jarvis at home (LAN only, #1215) or the local server on the Mac (tools/atlas-local.mjs); away from home Jarvis
// is not reachable and the buttons stay hidden
async function loadVariants(b) {
  if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(b) && b !== JARVIS_HTTPS && b !== JARVIS_TV_HTTP) return;
  try {
    const d = await (await fetch(b + '/api/atlas/variants', { cache: 'no-store' })).json();
    if (!d?.ok || !Array.isArray(d.places) || !d.places.length) return;
    const safe = u => typeof u === 'string' && /^\/(api\/atlas\/)?kit\/[\w%.-]+$/.test(u);
    family.variants = {};
    for (const p of d.places) family.variants[norm(String(p.label || ''))] = { raptor: (p.raptor || []).filter(safe), neanderthal: (p.neanderthal || []).filter(safe) };
    document.body.classList.add('fam-variants');
    setMode('real');
  } catch (e) { /* no versions: the buttons stay hidden */ }
}
function setMode(m) {
  family.mode = m;
  document.querySelectorAll('#famMode .fm-seg').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  family.onMode?.();
  if (Card.open && G.place && document.querySelector('#card .fam-gallery')) {   // reopen the open card with this version
    const p = G.place, oc = G.onClose, full = G.full; family.openPlace(p, oc);
    if (full) openFull();   // and stay full screen
  }
}
family.setMode = setMode;
family.has = (p, m) => !!family.variants?.[norm(p.label)]?.[m]?.length;
document.querySelectorAll('#famMode .fm-seg').forEach(b => b.addEventListener('choose', () => { T.beep(660 + 120 * ['real', 'raptor', 'neanderthal'].indexOf(b.dataset.mode), 80); setMode(b.dataset.mode); }));

load();
