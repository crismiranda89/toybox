// Toybox hub helpers (landing page + Wonder Lab): PT/EN labels, say-the-name-on-hover, the shelf
// layout (regular grid + empty slots), and navigation tiles. Needs shared/remote.js loaded first.
// The PT/EN pill and the Home button are shared components (shared/toybox.css, wired in remote.js).
(function () {
  const T = window.Toybox;
  let leaving = false;

  // Elements with data-pt / data-en get their text from the current language.
  function apply() {
    document.querySelectorAll('[data-pt]').forEach(el => { el.textContent = T.lang === 'pt' ? el.dataset.pt : el.dataset.en; });
    const tt = document.querySelector('meta[name="tb-title"]');
    if (tt) document.title = T.lang === 'pt' ? tt.dataset.pt : tt.dataset.en;
    fit();
  }
  // Shrink one-line labels until they fit their box (TV fonts differ from the Mac's).
  function fit() {
    document.querySelectorAll('.tile .label, .tile .sub, .fit').forEach(el => {
      el.style.fontSize = '';
      let fs = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > el.clientWidth + 1 && fs > 20) { fs -= 2; el.style.fontSize = fs + 'px'; }
    });
  }
  addEventListener('load', fit);
  try { document.fonts.ready.then(fit); } catch (e) { } // font-display: swap -> refit once the round font arrives
  document.addEventListener('langchange', apply);

  // ---- the shelf: a regular grid. Empty places become soft dashed slots (room for more games). ----
  // data-rows on .shelf sets the fewest rows (default 2). Up to 8 games: 4 x 2 tiles of 340 x 300. 9-10: 5 x 2 of 300 x 270. 11-15: 5 x 3 of 300 x 236.
  const SLOT = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6 L39 24 L58 25 L43 37 L48 56 L32 45 L16 56 L21 37 L6 25 L25 24Z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>';
  function layout() {
    const shelf = document.querySelector('.shelf'); if (!shelf) return;
    shelf.querySelectorAll('.slot').forEach(s => s.remove());
    const n = shelf.querySelectorAll('.tile').length;
    const cols = n > 8 ? 5 : 4, rows = Math.max(+(shelf.dataset.rows || 2), Math.ceil(n / cols));
    shelf.classList.toggle('c5', cols === 5); shelf.classList.toggle('r3', rows > 2);
    document.body.classList.toggle('many', rows > 2);
    for (let i = n; i < cols * rows; i++) { const s = document.createElement('div'); s.className = 'slot'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = SLOT; shelf.appendChild(s); }
    fit();
  }

  function labelOf(el) {
    if (el.dataset.sayPt) return T.lang === 'pt' ? el.dataset.sayPt : el.dataset.sayEn;
    const l = el.querySelector('.label, .tb-label');
    return l ? l.textContent : '';
  }

  // Say the tile's name shortly after the pointer lands on it (helps a pre-reader).
  let last = null, sayTimer = 0, quietUntil = 0;
  addEventListener('pointerover', e => {
    const el = e.target.closest && e.target.closest('[data-dwell]');
    if (el === last) return;
    last = el; clearTimeout(sayTimer);
    if (!el || el.dataset.lang) return;
    T.beep(520, 50, 'triangle', 0.06);
    sayTimer = setTimeout(() => { const s = labelOf(el); if (s && last === el && performance.now() > quietUntil) T.speak(s); }, 260);
  }, { passive: true });

  // Tiles with data-confirm (the grown-ups game) only "ask" on the first choose: a wiggle and
  // "this one is for grown-ups". A second choose within ASK_MS opens it. This works the same for
  // the pointer (it has to leave the tile and settle on it again: one dwell = one choose) and the
  // D-pad (OK twice). An arrow key or the time running out cancels the question.
  const ASK_MS = 10000;
  let asking = null, askTimer = 0;
  function unask() { clearTimeout(askTimer); if (asking) asking.classList.remove('ask'); asking = null; }
  // the question is also SHOWN on the tile (the TV may have no voice)
  const askText = el => T.t({ pt: el.dataset.askPt || 'Para crescidos!|Escolhe outra vez', en: el.dataset.askEn || 'For grown-ups!|Choose again' });
  function showAsk(el) {
    let m = el.querySelector('.askmsg');
    if (!m) { m = document.createElement('div'); m.className = 'askmsg'; m.setAttribute('aria-live', 'polite'); el.appendChild(m); }
    const [a, b] = askText(el).split('|');
    m.innerHTML = ''; const s1 = document.createElement('b'), s2 = document.createElement('span');
    s1.textContent = a; s2.textContent = b || ''; m.append(s1, s2);
  }
  document.addEventListener('langchange', () => { if (asking) showAsk(asking); });
  function ask(el) {
    unask(); asking = el;
    showAsk(el); el.classList.remove('ask'); void el.offsetWidth; el.classList.add('ask');
    T.beep(330, 160, 'triangle', 0.12);
    hush(1500); T.speak(T.t({ pt: el.dataset.confirmPt || 'Este é para crescidos.', en: el.dataset.confirmEn || 'This one is for grown-ups.' }));
    askTimer = setTimeout(unask, ASK_MS);
  }
  addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && asking) unask(); }, true);

  // Tiles with data-href: a quick squash-and-pop (180 ms), two happy notes, the page fades to the next
  // page's colour and we go at 220 ms. No zooming into the tile.
  const fade = document.createElement('div'); fade.id = 'tb-fade'; document.body.appendChild(fade);
  const GO_MS = 220;
  document.querySelectorAll('[data-href]').forEach(el => el.addEventListener('choose', () => {
    if (leaving) return;
    if (el.hasAttribute('data-confirm') && asking !== el) { ask(el); return; }
    unask();
    leaving = true; edge(null);
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    T.beep(660, 80); setTimeout(() => T.beep(990, 120), 90);
    const cs = getComputedStyle(el);
    fade.style.background = el.dataset.bg || (cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor);
    setTimeout(() => fade.classList.add('on'), 70);
    setTimeout(() => { location.href = el.dataset.href; }, GO_MS);
  }));
  // Coming back with the browser Back button can restore a frozen page: reset it.
  addEventListener('pageshow', () => {
    leaving = false; ddone = true; disarm(); unask(); edge(null); fade.classList.remove('on');
    document.querySelectorAll('.pop').forEach(el => el.classList.remove('pop'));
  });

  // ---- Settle-to-choose dwell (replaces shared/remote.js's dwell on the hubs) ----
  // remote.js counts dwell from the moment the pointer ENTERS a target, so a slow glide across the
  // shelf could launch a game nobody picked. Here the timer restarts while the pointer is still
  // travelling (> FAST px/ms over the last ~250 ms) or sits right at a tile's edge (outer INNER band):
  // he has to stop on a tile to choose it. Tiles: data-dwell="700" (nothing shows for the first
  // 150 ms, then a ring runs round the tile's border: shared/remote.js T.edge).
  // ARMING: tiles sit in the same spot on consecutive pages, so a resting, trembling pointer would
  // chain-choose on the next page. After load, dwell stays off until the pointer has moved > ARM_PX
  // from where it was first seen, or has been off that first target for ARM_OFF_MS. remote.js still
  // handles clicks, Enter and the D-pad; we just mark its dwell off with data-no-dwell.
  const FAST = 0.12, WIN = 250, INNER = 0.06, ARM_PX = 80, ARM_OFF_MS = 350;
  const edge = (el, p) => T.edge(el, p);
  const claim = () => document.querySelectorAll('[data-dwell]').forEach(el => el.setAttribute('data-no-dwell', ''));
  claim();
  let dcur = null, dstart = 0, ddone = false, samples = [];
  let armed = false, origin = null, firstEl = null, offSince = 0;
  function disarm() { armed = false; origin = null; firstEl = null; offSince = 0; document.body.classList.remove('armed'); }
  function targetAt(x, y) { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('[data-dwell]') : null; }
  function inner(el, x, y) {
    const r = el.getBoundingClientRect(), mx = r.width * INNER, my = r.height * INNER;
    return x > r.left + mx && x < r.right - mx && y > r.top + my && y < r.bottom - my;
  }
  addEventListener('pointermove', e => {
    const now = performance.now(), x = e.clientX, y = e.clientY;
    dpadPointer(x, y);
    const el = targetAt(x, y);
    if (!armed) {
      if (!origin) { origin = { x, y }; firstEl = el; }
      if (el === firstEl) offSince = 0; else if (!offSince) offSince = now;
      if (Math.hypot(x - origin.x, y - origin.y) > ARM_PX || (offSince && now - offSince > ARM_OFF_MS)) {
        armed = true; dcur = null; document.body.classList.add('armed');
      }
    }
    samples.push({ t: now, x, y });
    while (samples.length > 2 && now - samples[0].t > WIN) samples.shift();
    const s0 = samples[0], dt = now - s0.t;
    const fast = dt > 30 && Math.hypot(x - s0.x, y - s0.y) / Math.max(dt, WIN * 0.6) > FAST;
    if (el !== dcur) { dcur = el; dstart = now; ddone = false; }
    else if (el && !ddone && (fast || !inner(el, x, y))) dstart = now;
    wake();
  }, { passive: true });
  (function tick(now) {
    const el = dcur;
    if (armed && el && !ddone && !leaving && el.isConnected && el.offsetParent !== null) {
      const ms = +el.dataset.dwell || T.DWELL_MS;
      edge(el, T.edgeP(now - dstart, ms));
      if (now - dstart >= ms) { ddone = true; edge(null); T.choose(el); }
    } else if (!leaving) edge(null);
    requestAnimationFrame(tick);
  })(performance.now());

  // ---- idle 'peek': one tile at a time does a little hop, every 4 s (cheap: one element animates) ----
  let peekI = 0;
  setInterval(() => {
    if (document.body.classList.contains('still') || leaving) return;
    const tiles = [...document.querySelectorAll('.shelf .tile')]; if (!tiles.length) return;
    const t = tiles[peekI++ % tiles.length];
    if (t.classList.contains('tb-hover') || t.classList.contains('tb-focus')) return;
    t.classList.remove('peek'); void t.offsetWidth; t.classList.add('peek');
    setTimeout(() => t.classList.remove('peek'), 950);
  }, 4000);

  // Pause all idle motion after 20 s of no input (the TV just sits there otherwise).
  let stillTimer = 0;
  function wake() { if (document.body.classList.contains('still')) document.body.classList.remove('still'); clearTimeout(stillTimer); stillTimer = setTimeout(() => document.body.classList.add('still'), 20000); }
  addEventListener('keydown', wake);
  wake();

  // ---- D-pad + pointer together ----
  // remote.js keeps its dashed D-pad focus on a tile even after he picks up the pointer, so two
  // tiles looked selected. When the pointer really moves (> 40 px from where it was at the last key),
  // hide that focus. The next arrow key just shows it again (no jump); Enter then chooses what the
  // pointer is on instead of the hidden focus.
  let keyAt = null, hidden = [];
  function dpadPointer(x, y) {
    if (!keyAt) { keyAt = { x, y }; return; }
    if (Math.hypot(x - keyAt.x, y - keyAt.y) < 40) return;
    const f = [...document.querySelectorAll('.tb-focus')];
    if (f.length) { hidden = f; f.forEach(el => el.classList.remove('tb-focus')); }
  }
  addEventListener('keydown', e => {
    keyAt = { x: T.pointer.x, y: T.pointer.y };
    if (!hidden.length) return;
    const k = e.key, back = hidden.filter(el => el.isConnected && el.offsetParent !== null);
    hidden = [];
    if (k === 'Enter' || k === 'OK') {
      e.preventDefault(); e.stopImmediatePropagation();
      const el = dcur && dcur.isConnected ? dcur : null; if (el) T.choose(el);
    } else if (k.startsWith('Arrow') && back.length) {
      e.preventDefault(); e.stopImmediatePropagation();
      back.forEach(el => el.classList.add('tb-focus'));
    }
  }, true);

  // Don't let hover speech cut off a longer explanation.
  function hush(ms) { quietUntil = performance.now() + ms; clearTimeout(sayTimer); }

  T.hub = { apply, fit, hush, claim, unask, layout, get armed() { return armed; }, get asking() { return asking; } };
  layout();
  apply();
})();
