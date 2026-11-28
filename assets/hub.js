// Toybox hub helpers (landing page + Wonder Lab): PT/EN labels, say-the-name-on-hover, the shelf
// layout (one fixed grid of small tiles), and navigation tiles. The dwell itself (settle rule, arming)
// lives in shared/remote.js for every page. Needs shared/remote.js loaded first.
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
      el.style.fontSize = ''; el.classList.remove('two');
      let fs = parseFloat(getComputedStyle(el).fontSize);
      const kid = el.matches('.shelf .tile .label'), min = kid ? 26 : 20;   // kids' tile names never get tiny
      while (el.scrollWidth > el.clientWidth + 1 && fs > min) { fs -= 2; el.style.fontSize = fs + 'px'; }
      if (kid && el.scrollWidth > el.clientWidth + 1) {
        // still too long: two lines at 27px (shrinking a little more only if a single word is very long)
        el.style.fontSize = ''; el.classList.add('two'); fs = parseFloat(getComputedStyle(el).fontSize);
        while ((el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && fs > 22) { fs -= 1; el.style.fontSize = fs + 'px'; }
      }
    });
  }
  addEventListener('load', fit);
  try { document.fonts.ready.then(fit); } catch (e) { } // font-display: swap -> refit once the round font arrives
  document.addEventListener('langchange', apply);

  // ---- the shelf: rows of 240 x 220 tiles, at most 6 per row, balanced (cols = ceil(n / rows)), the last row
  // centred, every row on its own plank, and the block centred between the header (120) and the floor.
  const TW = 240, TH = 220, GX = 28, GY = 64, PLANK = 26, PAD = 36, TOP = 120;
  function layout() {
    const shelf = document.querySelector('.shelf'); if (!shelf) return;
    if (document.documentElement.classList.contains('phone')) {   // phone: CSS stacks the tiles, no planks
      shelf.style.width = shelf.style.top = ''; const old = document.querySelector('.planks'); if (old) old.remove();
      document.body.dataset.rows = 1; fit(); return;
    }
    const tiles = [...shelf.querySelectorAll(':scope > .tile')], n = Math.max(1, tiles.length);
    const rows = Math.ceil(n / 6), cols = Math.ceil(n / rows);
    const floor = +(shelf.dataset.floor || 984);
    const blockH = rows * TH + (rows - 1) * GY + PLANK;
    // the block's centre sits at 45% of the free space (a touch above the middle: it feels placed, not floating)
    const top = Math.max(TOP + 44, Math.round(TOP + (floor - TOP) * 0.45 - blockH / 2));
    shelf.style.width = (cols * TW + (cols - 1) * GX) + 'px';
    shelf.style.top = top + 'px';
    let pl = document.querySelector('.planks');
    if (!pl) { pl = document.createElement('div'); pl.className = 'planks'; pl.setAttribute('aria-hidden', 'true'); shelf.parentNode.insertBefore(pl, shelf); }
    pl.innerHTML = '';
    const wallW = cols * TW + (cols - 1) * GX + 2 * PAD + 48;
    const wall = document.createElement('div'); wall.className = 'wall';
    wall.style.width = wallW + 'px'; wall.style.left = Math.round((innerWidth - wallW) / 2) + 'px';
    wall.style.top = (top - 34) + 'px'; wall.style.height = (blockH + 34 + 30) + 'px';
    pl.appendChild(wall);
    for (let r = 0; r < rows; r++) {
      const inRow = Math.min(cols, n - r * cols), w = inRow * TW + (inRow - 1) * GX + 2 * PAD;
      const p = document.createElement('div'); p.className = 'plank';
      p.style.width = w + 'px'; p.style.left = Math.round((innerWidth - w) / 2) + 'px';
      p.style.top = (top + r * (TH + GY) + TH - 4) + 'px';
      pl.appendChild(p);
    }
    document.body.dataset.rows = rows;
    document.querySelectorAll('.tile[data-dwell]').forEach(el => el.setAttribute('data-edge', ''));
    fit();
  }
  addEventListener('resize', layout);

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
    leaving = true; T.edge(null);
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    T.beep(660, 80); setTimeout(() => T.beep(990, 120), 90);
    const cs = getComputedStyle(el);
    fade.style.background = el.dataset.bg || (cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor);
    T.leaveWith(el.dataset.bg || cs.backgroundColor);
    setTimeout(() => fade.classList.add('on'), 70);
    setTimeout(() => { location.href = el.dataset.href; }, GO_MS);
  }));
  // Coming back with the browser Back button can restore a frozen page: reset it (remote.js re-arms the dwell).
  addEventListener('pageshow', () => {
    leaving = false; unask(); T.edge(null); fade.classList.remove('on');
    document.querySelectorAll('.pop').forEach(el => el.classList.remove('pop'));
  });
  addEventListener('pointermove', e => { dpadPointer(e.clientX, e.clientY); wake(); }, { passive: true });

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
      const el = T.hovered && T.hovered.isConnected ? T.hovered : null; if (el) T.choose(el);
    } else if (k.startsWith('Arrow') && back.length) {
      e.preventDefault(); e.stopImmediatePropagation();
      back.forEach(el => el.classList.add('tb-focus'));
    }
  }, true);

  // Don't let hover speech cut off a longer explanation.
  function hush(ms) { quietUntil = performance.now() + ms; clearTimeout(sayTimer); }

  T.hub = { apply, fit, hush, claim() { }, unask, layout, get armed() { return T.armed; }, get asking() { return asking; } };
  layout();
  apply();
})();
