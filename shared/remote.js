// Toybox shared helpers for TV pointer remotes (LG Magic Remote, air mouse) and small children.
// No clicking needed: any element with [data-dwell] is chosen by hovering over it for DWELL_MS
// once the pointer has settled on it (see the settle rule below; a ring fills while you rest, and Home / PT-EN /
// [data-edge] tiles fill a ring round their own border). Clicks, Enter and the D-pad also work.
// Pages also load shared/toybox.css for the shared Home button, PT/EN pill and font.
// Usage: <script src="../../shared/remote.js"></script>, then Toybox.onChoose(el => ...) or el.addEventListener('choose', ...).
(function () {
  const DWELL_MS = 1300;
  const LANG_KEY = 'toybox.lang2';   // new key: English is the default again even where PT was saved before
  const T = window.Toybox = {
    DWELL_MS,
    lang: localStorage.getItem(LANG_KEY) || 'en',
    pointer: { x: -1, y: -1, active: false },
    setLang(l) { T.lang = l; localStorage.setItem(LANG_KEY, l); document.documentElement.lang = l === 'pt' ? 'pt-PT' : 'en'; document.dispatchEvent(new CustomEvent('langchange', { detail: l })); },
    // pick the current language from {pt:'…', en:'…'}
    t(o) { return typeof o === 'string' ? o : (o[T.lang] ?? o.pt ?? o.en); },
    // Read text aloud in the current language (best effort: TVs may have no voices; never throws).
    speak(text, lang) {
      try {
        const s = window.speechSynthesis; if (!s) return;
        s.cancel();
        const u = new SpeechSynthesisUtterance(text);
        const want = (lang || T.lang) === 'pt' ? 'pt-PT' : 'en-GB';
        u.lang = want;
        const v = s.getVoices().find(v => v.lang === want) || s.getVoices().find(v => v.lang.startsWith(want.slice(0, 2)));
        if (v) u.voice = v;
        u.rate = 0.9; u.pitch = 1.1;
        s.speak(u);
      } catch (e) { /* no speech on this device */ }
    },
    // little sound effects, no files
    beep(freq = 660, ms = 120, type = 'sine', vol = 0.15) {
      try {
        const ac = T._ac || (T._ac = new (window.AudioContext || window.webkitAudioContext)());
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.value = freq; g.gain.value = vol;
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + ms / 1000);
        o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + ms / 1000);
      } catch (e) { }
    },
    onChoose(fn) { document.addEventListener('choose', e => fn(e.target, e)); },
  };
  document.documentElement.lang = T.lang === 'pt' ? 'pt-PT' : 'en';

  // ---- dwell selection: ONE settle rule for every page (hubs and games) ----
  // The dwell only counts while the pointer has really STOPPED on a target:
  //  - it restarts while the pointer still travels (net speed over the last CALM_WIN ms > CALM px/ms,
  //    or > FAST over the last WIN ms), so a slow glide or a wandering arm never chooses;
  //  - it restarts while the pointer sits in the outer EDGE band of the target (6% of its size);
  //  - ARMING: after a page loads, nothing is chosen until the pointer has moved > ARM_PX from where it
  //    was first seen, or has been off that first target for ARM_OFF_MS (a resting, trembling hand on
  //    the last page's tile must not choose the tile that now sits under it). body gets .armed.
  // Timings come from data-dwell (ms): hub tiles 1200, Home / PT-EN 1200, grown-ups 2000.
  //  - ANCHOR: where the dwell (re)started is remembered; if the pointer wanders more than ANCHOR_PX from it,
  //    the dwell restarts there. A lazy drift (an arm resting on a lap, ~0.04 px/ms) never stays inside
  //    ANCHOR_PX for a whole dwell, while a trembling hand (a few px back and forth) does.
  const FAST = 0.18, WIN = 250, CALM = 0.05, CALM_WIN = 120, EDGE = 0.06, ARM_PX = 80, ARM_OFF_MS = 350, ANCHOR_PX = 24;
  let cur = null, start = 0, done = false, samples = [], anchor = { x: 0, y: 0 };
  let armed = false, origin = null, firstEl = null, offSince = 0;
  function disarm() { armed = false; origin = null; firstEl = null; offSince = 0; if (document.body) document.body.classList.remove('armed'); }
  const ring = document.createElement('div');
  ring.id = 'tb-ring';
  ring.innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/></svg>';
  const css = document.createElement('style');
  css.textContent = `#tb-ring{position:fixed;width:88px;height:88px;margin:-44px 0 0 -44px;pointer-events:none;z-index:9999;display:none}
#tb-ring circle{fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;stroke-dasharray:113;stroke-dashoffset:113;filter:drop-shadow(0 0 4px #0008);transform:rotate(-90deg);transform-origin:center}
[data-dwell]{cursor:pointer}
[data-dwell].tb-hover{outline:6px solid #fff;outline-offset:4px}
[data-dwell].tb-focus{outline:6px dashed #ffe14d;outline-offset:4px}`;
  document.head.appendChild(css);
  addEventListener('DOMContentLoaded', () => document.body.appendChild(ring));

  function choose(el) {
    if (!el) return;
    T.beep(880, 90);
    el.dispatchEvent(new CustomEvent('choose', { bubbles: true }));
  }
  T.choose = choose;

  function target(x, y) {
    const el = document.elementFromPoint(x, y);
    return el && el.closest ? el.closest('[data-dwell]') : null;
  }
  function inner(el, x, y) {
    const r = el.getBoundingClientRect(), mx = r.width * EDGE, my = r.height * EDGE;
    return x > r.left + mx && x < r.right - mx && y > r.top + my && y < r.bottom - my;
  }
  addEventListener('pointermove', e => {
    const now = performance.now(), x = e.clientX, y = e.clientY;
    T.pointer.x = x; T.pointer.y = y; T.pointer.active = true;
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    const el = target(x, y);
    if (!e.isTrusted) {   // a page's own synthetic nudge (e.g. to restart a dwell): retarget only
      if (el !== cur) { if (cur) cur.classList.remove('tb-hover'); cur = el; start = now; done = false; if (cur) cur.classList.add('tb-hover'); }
      return;
    }
    if (!armed) {
      if (!origin) { origin = { x, y }; firstEl = el; }
      if (el === firstEl) offSince = 0; else if (!offSince) offSince = now;
      if (Math.hypot(x - origin.x, y - origin.y) > ARM_PX || (offSince && now - offSince > ARM_OFF_MS)) {
        armed = true; start = now; document.body.classList.add('armed');
      }
    }
    samples.push({ t: now, x, y });
    while (samples.length > 2 && now - samples[0].t > 1000) samples.shift();
    // net speed over the last CALM_WIN ms (measured from the newest sample at least that old: a tremble nets out)
    let ref = samples[0]; for (const s of samples) { if (now - s.t >= CALM_WIN) ref = s; else break; }
    const calm = Math.hypot(x - ref.x, y - ref.y) / Math.max(now - ref.t, CALM_WIN);
    let w = samples[0]; for (const s of samples) { if (now - s.t <= WIN) { w = s; break; } }
    const fast = now - w.t > 30 && Math.hypot(x - w.x, y - w.y) / Math.max(now - w.t, WIN * 0.6) > FAST;
    if (el !== cur) {
      if (cur) cur.classList.remove('tb-hover');
      cur = el; start = now; done = false; anchor = { x, y };
      if (cur) cur.classList.add('tb-hover');
    } else if (cur && !done && (fast || calm > CALM || !inner(cur, x, y) || Math.hypot(x - anchor.x, y - anchor.y) > ANCHOR_PX)) { start = now; anchor = { x, y }; }
  }, { passive: true });
  addEventListener('click', e => { const el = target(e.clientX, e.clientY); if (el) { choose(el); done = true; } });
  // Coming back with the browser Back button can restore a frozen page: arm again from scratch.
  addEventListener('pageshow', e => { if (e.persisted) { disarm(); done = true; } });
  // what the pointer is on and when its dwell (re)started; start is 'now' while nothing may be chosen
  Object.defineProperty(T, 'hovered', { get: () => cur });
  Object.defineProperty(T, 'dwellStart', { get: () => (armed && !done ? start : performance.now()) });
  Object.defineProperty(T, 'armed', { get: () => armed });
  // ONE choosing cue for the whole Toybox: a yellow ring that runs round the chosen thing's own border.
  // The shared buttons (Home, PT/EN), anything with [data-edge], and every [data-dwell] target at least
  // EDGE_MIN px in both directions use it. Only small targets (or [data-ring]) keep the ring at the pointer.
  const EDGE_SEL = '.tb-home, .tb-seg, [data-edge]', EDGE_MIN = 120;
  const usesEdge = el => !el.hasAttribute('data-ring') && (el.matches(EDGE_SEL) || (el.offsetWidth >= EDGE_MIN && el.offsetHeight >= EDGE_MIN));
  // ---- edge ring: progress drawn round an element's border (one small SVG, only on the element being chosen) ----
  // Nothing shows for the first GRACE ms, so passing over a button never flickers.
  const GRACE = 150;
  function edgeP(elapsed, ms) { const g = Math.min(GRACE, ms * 0.2); return Math.max(0, Math.min(1, (elapsed - g) / (ms - g))); }
  let edgeEl = null, mine = false;   // mine: remote.js's own dwell drew it
  const SVGNS = 'http://www.w3.org/2000/svg';
  function edge(el, p) {
    if (edgeEl && (edgeEl !== el || !(p > 0))) { const s = edgeEl._tbEdge; if (s) s.style.display = 'none'; edgeEl = null; }
    if (!el || !(p > 0)) return;
    let s = el._tbEdge;
    if (!s || s.parentNode !== el) {
      s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', 'tb-edge'); s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6;overflow:visible';
      ['u', 'o'].forEach(c => { const r = document.createElementNS(SVGNS, 'rect'); r.setAttribute('class', c); r.setAttribute('fill', 'none'); s.appendChild(r); });
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.appendChild(s); el._tbEdge = s; s._w = 0;
    }
    // drawn inside the padding box (a target's own border, e.g. a transparent hit margin, stays outside it)
    const w = el.clientWidth, h = el.clientHeight;
    if (s._w !== w || s._h !== h) {
      const cs = getComputedStyle(el), sw = Math.min(w, h) >= 200 ? 10 : 8;
      const rad = Math.max(0, (parseFloat(cs.borderTopLeftRadius) || 0) - (parseFloat(cs.borderTopWidth) || 0));
      const rx = Math.max(0, Math.min(rad - sw / 2, (h - sw) / 2)), rw = w - sw, rh = h - sw;
      s._len = 2 * (rw + rh) - (8 - 2 * Math.PI) * rx;
      [...s.childNodes].forEach((r, i) => {
        r.setAttribute('x', sw / 2); r.setAttribute('y', sw / 2); r.setAttribute('width', rw); r.setAttribute('height', rh);
        r.setAttribute('rx', rx); r.setAttribute('ry', rx); r.setAttribute('stroke-width', i ? sw : sw + 4);
        r.setAttribute('stroke', i ? '#ffe14d' : '#2b2350');   // yellow on a dark under-stroke: reads on light and dark tiles
        r.setAttribute('stroke-linecap', 'round');
        r.style.strokeDasharray = s._len + ' ' + (s._len + 20);
      });
      s._w = w; s._h = h; s._q = -1;
    }
    s.style.display = '';
    const q = Math.round(p * 200) / 200;
    if (q !== s._q) { s._q = q; const off = s._len * (1 - q); s.childNodes[0].style.strokeDashoffset = off; s.childNodes[1].style.strokeDashoffset = off; }
    edgeEl = el;
  }
  T.edge = edge; T.edgeP = edgeP;

  // ---- 'almost there' + a soft rising tone while the ring runs ----
  // At 80% of the dwell the target gets .tb-press (pages style a tiny squash). On the hubs' tiles and the shared
  // Home / PT-EN buttons a very quiet tone rises with the ring, so he hears that something is about to happen;
  // it stops the moment he moves off (nothing chosen) and the choose beep follows when the ring closes.
  let pressEl = null, tone = null;
  const TONE_SEL = '[data-edge], .tb-home, .tb-seg, [data-tone]';
  function press(el) { if (pressEl === el) return; if (pressEl) pressEl.classList.remove('tb-press'); pressEl = el; if (el) el.classList.add('tb-press'); }
  function toneStop() {
    if (!tone) return;
    try { const n = T._ac.currentTime; tone.g.gain.cancelScheduledValues(n); tone.g.gain.setValueAtTime(tone.g.gain.value, n); tone.g.gain.exponentialRampToValueAtTime(0.0001, n + 0.08); tone.o.stop(n + 0.1); } catch (e) { }
    tone = null;
  }
  function toneStart(el, msLeft) {
    toneStop();
    try {
      const ac = T._ac; if (!ac || ac.state !== 'running') return;   // never wake audio just for this
      const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime, d = Math.max(0.1, msLeft / 1000);
      o.type = 'triangle'; o.frequency.setValueAtTime(392, n); o.frequency.linearRampToValueAtTime(740, n + d);
      g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.035, n + 0.08);
      o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + 0.05);
      tone = { o, g, el, s: start };
    } catch (e) { tone = null; }
  }
  (function tick(now) {
    if (cur && cur.hasAttribute('data-no-dwell')) start = now;   // a gated target's dwell only counts once it is allowed
    const live = armed && cur && !done && cur.isConnected && cur.offsetParent !== null && !cur.hasAttribute('data-no-dwell');
    if (tone && (!live || tone.el !== cur || tone.s !== start)) toneStop();
    if (!live || now - start < (+(cur && cur.dataset.dwell) || DWELL_MS) * 0.8) press(null);
    if (live) {
      const ms = +(cur.dataset.dwell || DWELL_MS) || DWELL_MS;
      const p = Math.max(0, Math.min(1, (now - start) / ms));
      if (p >= 0.8 && p < 1) press(cur);
      if (!tone && now - start > GRACE && p < 0.9 && cur.matches(TONE_SEL)) toneStart(cur, ms - (now - start));
      if (cur._tbUse === undefined || cur._tbUseW !== cur.offsetWidth) { cur._tbUseW = cur.offsetWidth; cur._tbUse = usesEdge(cur); }
      if (cur._tbUse) { ring.style.display = 'none'; mine = true; edge(cur, edgeP(now - start, ms)); }
      else {
        if (mine) { mine = false; edge(null); }
        // the pointer ring also waits out the grace time, so passing over things never flickers
        ring.style.display = now - start > GRACE ? 'block' : 'none'; ring.firstChild.firstChild.style.strokeDashoffset = 113 * (1 - p);
      }
      if (p >= 1) { done = true; ring.style.display = 'none'; if (mine) { mine = false; edge(null); } toneStop(); press(null); choose(cur); }
    } else { ring.style.display = 'none'; if (mine) { mine = false; edge(null); } }
    requestAnimationFrame(tick);
  })(performance.now());

  // ---- arriving: the hub that sent us here faded to a colour; fade in from that same colour (200 ms) ----
  T.leaveWith = bg => { try { sessionStorage.setItem('tb.arrive', JSON.stringify({ bg, t: Date.now() })); } catch (e) { } };
  (function arrive() {
    let a = null;
    try { a = JSON.parse(sessionStorage.getItem('tb.arrive') || 'null'); sessionStorage.removeItem('tb.arrive'); } catch (e) { }
    if (!a || !a.bg || Date.now() - a.t > 3000) return;
    const f = document.createElement('div');
    f.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:9000;pointer-events:none;opacity:1;transition:opacity .2s linear';
    f.style.background = a.bg;
    const put = () => { document.body.appendChild(f); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = '0'; })); setTimeout(() => f.remove(), 320); };
    if (document.body) put(); else addEventListener('DOMContentLoaded', put);
  })();

  // ---- shared header bits (shared/toybox.css): Home label, PT/EN pill ----
  function ui() {
    // the tab title follows the language too: <meta name="tb-title" data-pt="…" data-en="…">
    const tt = document.querySelector('meta[name="tb-title"]'); if (tt) document.title = T.lang === 'pt' ? tt.dataset.pt : tt.dataset.en;
    document.querySelectorAll('.tb-label[data-tb-pt]').forEach(el => { el.textContent = T.lang === 'pt' ? el.dataset.tbPt : el.dataset.tbEn; });
    document.querySelectorAll('.tb-lang [data-lang]').forEach(b => { b.classList.toggle('on', b.dataset.lang === T.lang); b.classList.toggle('tb-on', b.dataset.lang === T.lang); });
  }
  function uiInit() {
    ui();
    document.querySelectorAll('.tb-lang [data-lang]').forEach(b => b.addEventListener('choose', () => {
      if (b.dataset.lang === T.lang) return;
      T.speak(b.dataset.lang === 'pt' ? 'Português' : 'English', b.dataset.lang);   // the page may speak over this in its langchange
      T.setLang(b.dataset.lang);
    }));
  }
  document.addEventListener('langchange', ui);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', uiInit); else uiInit();

  // ---- D-pad / keyboard: move focus between [data-dwell] items, Enter chooses ----
  // [data-dpad-skip] (the grown-ups card) is never reached by Up/Down/Left: only ArrowRight from the
  // last item of its group (the last tile of the last shelf row) goes there; any arrow but Right comes back.
  // [data-dpad-up="selector"] on a container: Up from it with nothing straight above goes to that element.
  // An arrow that has nowhere to go gives a soft low beep (nothing jumps).
  let focus = null, skipFrom = null;
  const vis = el => el && el.isConnected && el.offsetParent !== null;
  function items() { return [...document.querySelectorAll('[data-dwell]:not([data-dpad-skip])')].filter(vis); }
  function setFocus(el) { if (focus) focus.classList.remove('tb-focus'); focus = el; if (el) { el.classList.add('tb-focus'); el.scrollIntoView?.({ block: 'nearest' }); } }
  const bump = () => T.beep(196, 70, 'sine', 0.06);
  addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'Enter' || k === 'OK') { if (focus && focus.isConnected) { choose(focus); e.preventDefault(); } return; }
    if (k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { document.dispatchEvent(new CustomEvent('back')); e.preventDefault(); return; }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (!dir) return;
    e.preventDefault();
    const list = items(); if (!list.length) return;
    if (!focus || !focus.isConnected) { setFocus(list[0]); return; }
    if (focus.hasAttribute('data-dpad-skip')) {
      if (k === 'ArrowLeft' || k === 'ArrowUp') setFocus(vis(skipFrom) ? skipFrom : list[list.length - 1]); else bump();
      return;
    }
    const r0 = focus.getBoundingClientRect(), c0 = [r0.left + r0.width / 2, r0.top + r0.height / 2];
    // Prefer things in the same row (Left/Right) or column (Up/Down). Left/Right never leave the row
    // (the end of a row is the end); Up/Down fall back to the nearest thing that way.
    const lined = r => dir[0] ? Math.min(r.bottom, r0.bottom) - Math.max(r.top, r0.top) > 8 : Math.min(r.right, r0.right) - Math.max(r.left, r0.left) > 8;
    let best = null, bd = 1e9, loose = null, ld = 1e9;
    for (const el of list) {
      if (el === focus) continue;
      const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - c0[0], dy = r.top + r.height / 2 - c0[1];
      const along = dx * dir[0] + dy * dir[1]; if (along <= 4) continue;
      const d = along + 2.5 * Math.abs(dx * dir[1] + dy * dir[0]);
      if (lined(r)) { if (d < bd) { bd = d; best = el; } }
      else if (d < ld) { ld = d; loose = el; }
    }
    if (!best && k === 'ArrowUp') {
      const up = focus.closest('[data-dpad-up]'), t = up && document.querySelector(up.dataset.dpadUp);
      if (vis(t)) best = t;
    }
    if (!best && k === 'ArrowRight') {
      const sibs = focus.parentElement ? [...focus.parentElement.querySelectorAll(':scope > [data-dwell]')].filter(vis) : [];
      const skip = [...document.querySelectorAll('[data-dwell][data-dpad-skip]')].filter(vis)[0];
      if (skip && sibs.length > 1 && sibs[sibs.length - 1] === focus) { skipFrom = focus; best = skip; }
    }
    if (!best && dir[1]) best = loose;
    if (best) setFocus(best); else bump();
  });
})();
