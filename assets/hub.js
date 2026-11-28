// Toybox hub helpers (landing page + Wonder Lab): PT/EN labels, language toggle,
// say-the-name-on-hover, and navigation tiles. Needs shared/remote.js loaded first.
(function () {
  const T = window.Toybox;
  let leaving = false;

  // Elements with data-pt / data-en get their text from the current language.
  function apply() {
    document.querySelectorAll('[data-pt]').forEach(el => { el.textContent = T.lang === 'pt' ? el.dataset.pt : el.dataset.en; });
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('on', b.dataset.lang === T.lang));
    const tt = document.querySelector('meta[name="tb-title"]');
    if (tt) document.title = T.lang === 'pt' ? tt.dataset.pt : tt.dataset.en;
    fit();
  }
  // Shrink one-line labels until they fit their box (TV fonts differ from the Mac's).
  function fit() {
    document.querySelectorAll('.tile .label, .tile .sub, .fit').forEach(el => {
      el.style.fontSize = '';
      let fs = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > el.clientWidth + 1 && fs > 22) { fs -= 2; el.style.fontSize = fs + 'px'; }
    });
  }
  addEventListener('load', fit);
  try { document.fonts.ready.then(fit); } catch (e) { } // font-display: swap -> refit once the round font arrives
  document.addEventListener('langchange', apply);

  function labelOf(el) {
    if (el.dataset.sayPt) return T.lang === 'pt' ? el.dataset.sayPt : el.dataset.sayEn;
    const l = el.querySelector('.label');
    return l ? l.textContent : '';
  }

  // Say the tile's name shortly after the pointer lands on it (helps a pre-reader).
  let last = null, sayTimer = 0, quietUntil = 0;
  addEventListener('pointerover', e => {
    const el = e.target.closest && e.target.closest('[data-dwell]');
    if (el === last) return;
    last = el; clearTimeout(sayTimer);
    if (!el) return;
    T.beep(520, 50, 'triangle', 0.06);
    sayTimer = setTimeout(() => { const s = labelOf(el); if (s && last === el && performance.now() > quietUntil) T.speak(s); }, 260);
  }, { passive: true });

  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('choose', () => {
    T.setLang(b.dataset.lang);
    T.speak(b.dataset.lang === 'pt' ? 'Português' : 'English');
  }));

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
    const f = el.querySelector('.fill'); if (f) f.style.transform = 'scaleX(0)';
  }
  addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && asking) unask(); }, true);

  // Tiles with data-href go there after a little "pop".
  document.querySelectorAll('[data-href]').forEach(el => el.addEventListener('choose', () => {
    if (leaving) return;
    if (el.hasAttribute('data-confirm') && asking !== el) { ask(el); return; }
    unask();
    leaving = true;
    el.classList.add('going');
    T.beep(660, 90); setTimeout(() => T.beep(990, 140), 110);
    setTimeout(() => { location.href = el.dataset.href; }, 420);
  }));
  // Coming back with the browser Back button can restore a frozen page: reset it.
  addEventListener('pageshow', () => { leaving = false; ddone = true; disarm(); unask(); setFill(null, 0); document.querySelectorAll('.going').forEach(el => el.classList.remove('going')); document.querySelectorAll('.tile .fill').forEach(f => f.style.transform = 'scaleX(0)'); });

  // ---- Settle-to-choose dwell (replaces shared/remote.js's dwell on the hubs) ----
  // remote.js counts dwell from the moment the pointer ENTERS a target, so a slow glide across a
  // 560 px tile could launch a game nobody picked. Here the timer restarts while the pointer is
  // still travelling (> FAST px/ms over the last ~250 ms) or sits near a tile's edge (outside its
  // inner 80%): he has to stop on a tile to choose it.
  // ARMING: tiles sit in the same spot on consecutive pages (Wonder Lab tile -> Animal Cards tile,
  // a game's Home -> the lab's Home), so a resting, trembling pointer would chain-choose on the next
  // page. After load, dwell stays off until the pointer has moved > ARM_PX from where it was first
  // seen, or has been off that first target for ARM_OFF_MS. remote.js still handles clicks, Enter
  // and the D-pad; we just mark its dwell off with data-no-dwell.
  const FAST = 0.12, WIN = 250, INNER = 0.1, ARM_PX = 80, ARM_OFF_MS = 350;
  const ring = document.createElement('div');
  ring.id = 'hub-ring';
  // the ring sits above the pointer (a little right), not on it, so it never hides the label being chosen
  const RING_DX = 44, RING_DY = 96;
  ring.innerHTML = '<svg viewBox="0 0 44 44"><circle class="trk" cx="22" cy="22" r="18"/><circle class="bar" cx="22" cy="22" r="18"/></svg>';
  const bar = ring.querySelector('.bar');
  document.body.appendChild(ring);
  const claim = () => document.querySelectorAll('[data-dwell]').forEach(el => el.setAttribute('data-no-dwell', ''));
  claim();
  let dcur = null, dstart = 0, ddone = false, samples = [];
  let armed = false, origin = null, firstEl = null, offSince = 0;
  function disarm() { armed = false; origin = null; firstEl = null; offSince = 0; document.body.classList.remove('armed'); }
  // the bottom fill bar of the tile being dwelt on (see hub.css .tile .fill)
  let fillEl = null, fillP = -1;
  function setFill(el, p) {
    if (fillEl && (!el || fillEl.parentNode !== el)) { fillEl.style.transform = 'scaleX(0)'; fillEl = null; fillP = -1; }
    if (!el || !el.classList.contains('tile')) return;
    if (!fillEl) { fillEl = el.querySelector('.fill'); if (!fillEl) { fillEl = document.createElement('div'); fillEl.className = 'fill'; (el.querySelector(':scope > .cap') || el).appendChild(fillEl); } }
    const q = Math.round(p * 100) / 100; if (q !== fillP) { fillP = q; fillEl.style.transform = `scaleX(${q})`; }
  }
  function targetAt(x, y) { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('[data-dwell]') : null; }
  function inner(el, x, y) {
    const r = el.getBoundingClientRect(), mx = r.width * INNER, my = r.height * INNER;
    return x > r.left + mx && x < r.right - mx && y > r.top + my && y < r.bottom - my;
  }
  addEventListener('pointermove', e => {
    const now = performance.now(), x = e.clientX, y = e.clientY;
    ring.style.transform = `translate(${x + (x > innerWidth - 120 ? -RING_DX : RING_DX)}px,${y + (y < 150 ? RING_DY : -RING_DY)}px)`;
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
      const p = Math.max(0, Math.min(1, (now - dstart) / ms));
      ring.style.display = 'block';
      bar.style.strokeDashoffset = 113 * (1 - p);
      setFill(el, p);
      if (p >= 1) { ddone = true; ring.style.display = 'none'; T.choose(el); if (!leaving) setFill(null, 0); }
    } else {
      if (ring.style.display !== 'none') ring.style.display = 'none';
      if (fillEl && !leaving) setFill(null, 0);
    }
    requestAnimationFrame(tick);
  })(performance.now());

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
  let keyAt = null, hidden = [], synth = false;
  function dpadPointer(x, y) {
    if (!keyAt) { keyAt = { x, y }; return; }
    if (Math.hypot(x - keyAt.x, y - keyAt.y) < 40) return;
    const f = [...document.querySelectorAll('.tb-focus')];
    if (f.length) { hidden = f; f.forEach(el => el.classList.remove('tb-focus')); }
  }
  addEventListener('keydown', e => {
    if (synth) return;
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
  // remote.js has no public setFocus. To send its D-pad focus to `el`, briefly hide every other
  // choosable from it and replay `key` (the direction from the current focus to el).
  function focusTo(el, key) {
    const others = [...document.querySelectorAll('[data-dwell]')].filter(x => x !== el && !x.classList.contains('tb-focus'));
    const saved = others.map(x => [x, x.getAttribute('data-dwell')]);
    others.forEach(x => x.removeAttribute('data-dwell'));
    synth = true;
    try { dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); }
    finally { synth = false; saved.forEach(([x, v]) => x.setAttribute('data-dwell', v)); }
  }

  // Don't let hover speech cut off a longer explanation (e.g. the Puppy card).
  function hush(ms) { quietUntil = performance.now() + ms; clearTimeout(sayTimer); }

  T.hub = { apply, fit, hush, claim, unask, focusTo, get synth() { return synth; }, get armed() { return armed; }, get asking() { return asking; } };
  apply();
})();
