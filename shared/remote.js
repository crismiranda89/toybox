// Toybox shared helpers for TV pointer remotes (LG Magic Remote, air mouse) and small children.
// No clicking needed: any element with [data-dwell] is chosen by hovering over it for DWELL_MS
// (a ring fills while you hover; shared Home / PT-EN buttons fill a ring round their border). Clicks, Enter and the D-pad also work.
// Pages also load shared/toybox.css for the shared Home button, PT/EN pill and font.
// Usage: <script src="../../shared/remote.js"></script>, then Toybox.onChoose(el => ...) or el.addEventListener('choose', ...).
(function () {
  const DWELL_MS = 900;
  const LANG_KEY = 'toybox.lang';
  const T = window.Toybox = {
    DWELL_MS,
    lang: localStorage.getItem(LANG_KEY) || 'pt',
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

  // ---- dwell selection ----
  let cur = null, start = 0, done = false;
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
  addEventListener('pointermove', e => {
    T.pointer.x = e.clientX; T.pointer.y = e.clientY; T.pointer.active = true;
    ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px';
    const el = target(e.clientX, e.clientY);
    if (el !== cur) {
      if (cur) cur.classList.remove('tb-hover');
      cur = el; start = performance.now(); done = false;
      if (cur) cur.classList.add('tb-hover');
    }
  }, { passive: true });
  addEventListener('click', e => { const el = target(e.clientX, e.clientY); if (el) { choose(el); done = true; } });
  // The shared buttons (Home, PT/EN: shared/toybox.css) and anything with [data-edge] show their dwell
  // as a ring running round their own border instead of the ring at the pointer.
  const EDGE_SEL = '.tb-home, .tb-seg, [data-edge]';
  // ---- edge ring: progress drawn round an element's border (one small SVG, only on the element being chosen) ----
  // Nothing shows for the first GRACE ms, so passing over a button never flickers.
  const GRACE = 150;
  function edgeP(elapsed, ms) { const g = Math.min(GRACE, ms * 0.2); return Math.max(0, Math.min(1, (elapsed - g) / (ms - g))); }
  let edgeEl = null, mine = false;   // mine: remote.js's own dwell drew it (hub.js draws through T.edge too)
  const SVGNS = 'http://www.w3.org/2000/svg';
  function edge(el, p) {
    if (edgeEl && (edgeEl !== el || !(p > 0))) { const s = edgeEl._tbEdge; if (s) s.style.display = 'none'; edgeEl = null; }
    if (!el || !(p > 0)) return;
    let s = el._tbEdge;
    if (!s || s.parentNode !== el) {
      s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', 'tb-edge'); s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6;overflow:visible';
      ['u', 'o'].forEach(c => { const r = document.createElementNS(SVGNS, 'rect'); r.setAttribute('class', c); r.setAttribute('fill', 'none'); s.appendChild(r); });
      el.appendChild(s); el._tbEdge = s; s._w = 0;
    }
    const w = el.offsetWidth, h = el.offsetHeight;
    if (s._w !== w || s._h !== h) {
      const sw = Math.min(w, h) >= 200 ? 10 : 8, rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const rx = Math.max(0, Math.min(rad - sw / 2, (h - sw) / 2)), rw = w - sw, rh = h - sw;
      s._len = 2 * (rw + rh) - (8 - 2 * Math.PI) * rx;
      [...s.childNodes].forEach((r, i) => {
        r.setAttribute('x', sw / 2); r.setAttribute('y', sw / 2); r.setAttribute('width', rw); r.setAttribute('height', rh);
        r.setAttribute('rx', rx); r.setAttribute('ry', rx); r.setAttribute('stroke-width', i ? sw : sw + 4);
        r.setAttribute('stroke', i ? '#fff' : '#2b235066'); r.setAttribute('stroke-linecap', 'round');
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

  (function tick(now) {
    if (cur && !done && cur.isConnected && !cur.hasAttribute('data-no-dwell')) {
      const ms = +(cur.dataset.dwell || DWELL_MS) || DWELL_MS;
      const p = Math.min(1, (now - start) / ms);
      if (cur.matches(EDGE_SEL)) { ring.style.display = 'none'; mine = true; edge(cur, edgeP(now - start, ms)); }
      else { if (mine) { mine = false; edge(null); } ring.style.display = 'block'; ring.firstChild.firstChild.style.strokeDashoffset = 113 * (1 - p); }
      if (p >= 1) { done = true; ring.style.display = 'none'; if (mine) { mine = false; edge(null); } choose(cur); }
    } else { ring.style.display = 'none'; if (mine) { mine = false; edge(null); } }
    requestAnimationFrame(tick);
  })(performance.now());


  // ---- shared header bits (shared/toybox.css): Home label, PT/EN pill ----
  function ui() {
    document.querySelectorAll('.tb-label[data-tb-pt]').forEach(el => { el.textContent = T.lang === 'pt' ? el.dataset.tbPt : el.dataset.tbEn; });
    document.querySelectorAll('.tb-lang [data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === T.lang));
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
  let focus = null;
  function items() { return [...document.querySelectorAll('[data-dwell]')].filter(el => el.offsetParent !== null); }
  function setFocus(el) { if (focus) focus.classList.remove('tb-focus'); focus = el; if (el) { el.classList.add('tb-focus'); el.scrollIntoView?.({ block: 'nearest' }); } }
  addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'Enter' || k === 'OK') { if (focus && focus.isConnected) { choose(focus); e.preventDefault(); } return; }
    if (k === 'Backspace' || k === 'GoBack' || e.keyCode === 461) { document.dispatchEvent(new CustomEvent('back')); e.preventDefault(); return; }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (!dir) return;
    e.preventDefault();
    const list = items(); if (!list.length) return;
    if (!focus || !focus.isConnected) { setFocus(list[0]); return; }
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
    if (!best && dir[1]) best = loose;
    if (best) setFocus(best);
  });
})();
