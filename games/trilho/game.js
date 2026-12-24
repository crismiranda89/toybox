// Turma do Trilho: the playing part. Input (pointer, keys, gamepads), camera, drawing. Screens are in index.html.
(() => {
  const A = TrilhoArt, X = TrilhoSound, sim = TrilhoSim, TAU = Math.PI * 2;
  const cv = document.getElementById('cv'), g = cv.getContext('2d', { alpha: false });
  const COL = ['#ff5f8f', '#ffd23f', '#5fc8ff', '#7bd651', '#c07bff', '#ff9f43'];
  let S = null, R = null;                                     // the running level and what is only for show
  const G = { mode: 'demo', onEnd: null, get S() { return S; }, fps: 60 };

  // ---------- input ----------
  const keys = {}, used = [0, -99], ptr = { x: 960, y: 700, ax: 0, ay: 0, on: false, tap: 0 };
  const MAP = { ArrowLeft: [0, 'l'], ArrowRight: [0, 'r'], ArrowUp: [0, 'u'], Enter: [0, 'u'], ' ': [0, 'u'], a: [1, 'l'], d: [1, 'r'], w: [1, 'u'] };
  const keyOf = e => MAP[e.key] || MAP[(e.key || '').toLowerCase()];
  addEventListener('keydown', e => {
    if (G.mode !== 'play') return; const m = keyOf(e); if (!m && e.key !== 'ArrowDown') return;
    e.preventDefault(); e.stopImmediatePropagation(); if (!m) return;
    const who = S.players.length > 1 ? m[0] : 0; keys[who + m[1]] = true; used[who] = S.t;
    if (!who) { ptr.on = false; ptr.ax = ptr.x; ptr.ay = ptr.y; }
  }, true);
  addEventListener('keyup', e => { const m = keyOf(e); if (m) { keys['0' + m[1]] = keys['0' + m[1]] && m[0] === 1 && S && S.players.length > 1; keys[m[0] + m[1]] = false; } }, true);
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const at = e => { ptr.x = e.clientX; ptr.y = e.clientY; };
  addEventListener('pointermove', e => { at(e); if (e.pointerType === 'touch') return; if (Math.hypot(ptr.x - ptr.ax, ptr.y - ptr.ay) > 80) ptr.on = true; });
  addEventListener('pointerdown', e => { at(e); if (G.mode === 'play' && !(e.target.closest && e.target.closest('[data-dwell]'))) { ptr.on = true; ptr.touch = e.pointerType === 'touch'; ptr.tap = .16; } });
  ['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, e => { if (e.pointerType === 'touch') { ptr.on = false; ptr.ax = ptr.x; ptr.ay = ptr.y; } }));
  // gamepads: on the screens they act as the arrow keys and OK; in the game they steer
  const padWas = {};
  function pads() { let l = []; try { l = [...navigator.getGamepads()].filter(p => p && p.connected); } catch (e) { } return l; }
  function padState(p) { const b = i => p.buttons[i] && p.buttons[i].pressed, x = p.axes[0] || 0; return { x: b(14) ? -1 : b(15) ? 1 : Math.abs(x) > .25 ? x : 0, y: b(12) ? -1 : b(13) ? 1 : Math.abs(p.axes[1]) > .5 ? Math.sign(p.axes[1]) : 0, a: b(0) || b(2) || b(3), back: b(1) }; }
  function padMenu() {
    pads().forEach(p => {
      const s = padState(p), k = s.a ? 'Enter' : s.back ? 'Backspace' : s.x > .5 ? 'ArrowRight' : s.x < -.5 ? 'ArrowLeft' : s.y > 0 ? 'ArrowDown' : s.y < 0 ? 'ArrowUp' : '';
      if (k === padWas[p.index]) return; padWas[p.index] = k; if (!k || (G.mode === 'play' && k !== 'Backspace')) return;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    });
  }
  function control(i) {
    const p = S.players[i], c = { x: 0, up: false, assist: 2 }, two = S.players.length > 1;
    if (S.ended) return c;
    if (G.mode === 'demo' || G.auto) { if (i === 0 || G.auto) return sim.brain(S, p, G.auto ? !G.lazy : true); }
    else {
      const l = pads(), pad = two ? (l.length > 1 ? l[i] : i ? l[0] : null) : l[0];
      if (pad) { const s = padState(pad); if (s.x || s.a) { used[i] = S.t; if (!i) { ptr.on = false; ptr.ax = ptr.x; ptr.ay = ptr.y; } c.x = s.x; c.up = s.a; return c; } }
      const x = (keys[i + 'r'] ? 1 : 0) - (keys[i + 'l'] ? 1 : 0), up = !!keys[i + 'u'];
      if (x || up) { used[i] = S.t; c.x = x; c.up = up; return c; }
      if (i === 0) {
        if (!ptr.on) return c;
        const dx = ptr.x - (p.x - R.cx), a = Math.abs(dx);
        c.x = a < 60 ? 0 : Math.sign(dx) * Math.min(1, .35 + (a - 60) / 260 * .65);
        c.up = ptr.tap > 0 || (p.y - R.cy) - ptr.y > 260; return c;
      }
      if (S.t - used[1] < 6) return c;
    }
    const q = S.players[0], d = q.x - 120 * (q.face || 1) - p.x;                 // nobody on the second player: it follows the first
    c.x = Math.abs(d) < 60 ? 0 : Math.max(-1, Math.min(1, d / 170)); c.up = q.y < p.y - 130 && Math.abs(q.x - p.x) < 420 && !q.bubble; return c;
  }

  // ---------- little things that fly about ----------
  function puff(x, y, n, col, v, up, life) { for (let i = 0; i < n && R.bits.length < 130; i++) { const a = Math.random() * TAU; R.bits.push({ x, y, vx: Math.cos(a) * v * Math.random(), vy: Math.sin(a) * v * Math.random() - up, r: 5 + Math.random() * 9, c: col || COL[i % 6], t: 0, life: life || .7, star: col === '*' }); } }
  function fx(k, p, o) {
    const quiet = G.mode === 'demo';
    if (k === 'jump') puff(p.x, p.y, 4, '#ffffff', 90, 10, .35);
    if (k === 'land') puff(p.x, p.y, 5, '#ffffff', 150, 20, .35);
    if (k === 'splash') puff(p.x, 985, 14, '#dff6ff', 330, 330, .8);
    if (k === 'smash') { puff(o.x + 60, o.y - 60, 16, '#a8a3b8', 480, 220, .8); R.shake = .3; }
    if (k === 'pop') puff(p.x, p.y - 60, 8, '#ffffff', 220, 0, .4);
    if (k === 'power') { puff(p.x, p.y - 60, 16, '*', 420, 120, .8); if (!quiet) X.say('power' + o.k); }
    if (k === 'button' && !quiet) X.say('bridge');
    if (k === 'star') puff(o.x, o.y, 3, '*', 160, 40, .4);
    if (k === 'item') { puff(o.x, o.y, 14, '', 360, 120, .8); R.fly.push({ x: o.x - R.cx, y: o.y - R.cy, i: S.got - 1, n: o.n, t: 0 }); }
    if (k === 'goal') { R.endT = 0; if (!quiet) { X.sfx.goal(); X.say(500, 'end-' + S.L.kind); } return; }
    if (!quiet && X.sfx[k]) X.sfx[k]();
  }

  // ---------- start a level ----------
  G.start = (w, l, heroes, mode, opts) => {
    const L = TrilhoLevels.build(w, l); G.mode = mode; Object.assign(G, { auto: false, lazy: false }, opts);
    R = { cx: 0, cy: 0, bits: [], fly: [], deco: A.decorate(L), trail: heroes.map(() => []), shake: 0, endT: -1, t: 0, told: false };
    S = sim.Sim(L, heroes, fx); used[0] = 0; used[1] = -99; ptr.on = false; ptr.ax = ptr.x; ptr.ay = ptr.y; ptr.tap = 0;
    for (const k in keys) keys[k] = false; A.background(L.world);
  };

  // ---------- one picture ----------
  const HUDX = n => 960 - (n - 1) * 44;
  function draw(dt) {
    const L = S.L, id = L.world, t = R.t, ps = S.players, two = ps.length > 1;
    const mx = two ? (ps[0].x + ps[1].x) / 2 : ps[0].x + ps[0].face * 60, my = Math.min(...ps.map(p => p.y));
    const tx = Math.max(0, Math.min(L.width - 1920, mx - 900)), ty = Math.min(0, my - 520), k = 1 - Math.pow(.02, dt);
    R.cx += (tx - R.cx) * k; R.cy += (ty - R.cy) * k * .8; R.shake = Math.max(0, R.shake - dt);
    const cx = R.cx, cy = R.cy + (R.shake ? Math.sin(t * 70) * R.shake * 30 : 0), x0 = cx - 60, x1 = cx + 1980, see = (x, m) => x > x0 - m && x < x1 + m;
    g.setTransform(cv.width / 1920, 0, 0, cv.height / 1080, 0, 0);
    A.drawBack(g, id, cx, cy); A.water(g, id, cx, cy, t);
    g.save(); g.translate(-cx, -cy);
    for (const w of L.winds) if (see(w.x, 100)) A.wind(g, w, t);
    if (see(L.goal.x, 300) && L.kind !== 'feed') A.goal(g, L.kind, L.goal.x, L.goal.y + 4, happy(), t);
    for (const d of R.deco) if (see(d.x, 220)) A.decor(g, d);
    for (const s of L.solids) if (s.x < x1 && s.x + s.w > x0) A.solid(g, id, s, cx, cx + 1920);
    for (const p of L.plats) if (p.x < x1 && p.x + p.w > x0) A.plat(g, id, p, t);
    if (see(L.goal.x, 300) && L.kind === 'feed') A.goal(g, L.kind, L.goal.x, L.goal.y + 4, happy(), t);
    for (const s of L.springs) if (see(s.x, 100)) A.spring(g, s, S.t);
    for (const r of L.rocks) if (see(r.x, 200)) A.rock(g, r, id);
    for (const b of L.buttons) if (see(b.x, 100)) A.button(g, b);
    for (const s of L.snails) if (see(s.x, 100)) A.snail(g, s, S.t);
    for (const s of L.stars) if (!s.got && see(s.x, 40)) A.star(g, s, t);
    for (const it of L.items) if (see(it.x, 120)) A.item(g, L.kind, it, t);
    for (const q of L.powers) if (see(q.x, 100)) A.power(g, q, t);
    if (L.kind === 'friends') parade(t);
    for (let i = ps.length - 1; i >= 0; i--) hero(ps[i], t);
    if (R.endT >= 0 && L.kind === 'feed') L.items.filter(i => i.got).forEach((it, i) => { const q = (R.endT - .4 - i * .16) / .55; if (q > 0 && q < 1) { const h = ps[0]; A.icon(g, 'feed', it.n, h.x + (L.goal.x - h.x) * q, h.y - 90 + (L.goal.y - 175 - h.y + 90) * q - Math.sin(q * Math.PI) * 170, .9); } });
    bits(dt); g.restore();
    A.ambient(g, id, cx, t);
    if (G.mode === 'play') hud(dt);
  }
  const happy = () => R.endT < 0 ? 0 : S.L.kind === 'feed' ? Math.max(0, Math.min(1, (R.endT - .7) / 1.6)) : Math.min(1, R.endT / 1.5);
  function parade(t) {
    const n = [0, 0], L = S.L;
    for (const it of L.items) if (it.got) {
      const pi = it.by.i, tr = R.trail[pi], j = n[pi]++, q = tr[Math.max(0, tr.length - 1 - (j + 1) * 6)] || [it.by.x, it.by.y];
      let x = q[0], y = q[1];
      if (R.endT > .5) { const e = Math.min(1, Math.max(0, (R.endT - .5 - j * .22) / 1.1)); if (e >= 1) continue; x += (L.goal.x - x) * e; y += (L.goal.y - y) * e; }
      it.sx = it.sx === undefined ? it.x : it.sx + (x - it.sx) * .22; it.sy = it.sy === undefined ? it.y : it.sy + (y - it.sy) * .3;
      const mv = Math.abs(x - it.sx) > 3; A.baby(g, it.sx, it.sy, it.n, t + j * .3, .8, mv ? Math.abs(Math.sin(t * 11 + j)) * 16 : 0);
    }
  }
  function hero(p, t) {
    const still = Math.abs(p.vx) < 40, blink = p.power && p.powerT < 2.5 && Math.floor(t * 8) % 2;
    A.hero(g, p.k, p.x, p.y + 3, { t, run: p.run, air: !p.ground && !p.bubble, moving: !still && !S.ended, sq: p.sq, face: p.face, vy: p.vy, giant: p.power === 3, power: blink ? 0 : p.power, dance: S.ended ? 1 : 0, seed: p.i * .4 });
    if (p.bubble) g.drawImage(A.bubble, p.x - 105, p.y - 165, 210, 210);
    if (S.players.length > 1 && G.mode === 'play' && S.t < 8) { const y = p.y - 190 - Math.abs(Math.sin(t * 4)) * 14; A.el(g, p.x, y, 34, 34, p.i ? '#ff4f8b' : '#2f7dff'); g.fillStyle = '#fff'; g.font = '900 44px "Toybox Round", sans-serif'; g.textAlign = 'center'; g.fillText(p.i + 1, p.x, y + 16); }
  }
  function bits(dt) {
    for (const b of R.bits) { b.t += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.t / b.life; if (k <= 0) continue; if (b.star) g.drawImage(A.starSpr, b.x - 16 * k, b.y - 16 * k, 32 * k, 32 * k); else A.el(g, b.x, b.y, b.r * k, b.r * k, b.c); }
    R.bits = R.bits.filter(b => b.t < b.life);
  }
  function hud(dt) {
    const L = S.L, n = L.items.length, x0 = HUDX(n);
    A.rr(g, x0 - 76, 16, (n - 1) * 88 + 152, 116, 58, 'rgba(36,64,94,.28)'); A.rr(g, 1634, 20, 252, 108, 54, 'rgba(36,64,94,.28)');
    A.rr(g, x0 - 70, 22, (n - 1) * 88 + 140, 104, 52, 'rgba(255,255,255,.95)');
    for (let i = 0; i < n; i++) { const x = x0 + i * 88; if (i < S.got && !R.fly.some(f => f.i === i)) A.icon(g, L.kind, S.L.items.filter(q => q.got).sort((a, b) => a.at - b.at)[i].n, x, 74, .82); else A.el(g, x, 74, 26, 26, 'rgba(60,80,110,.18)'); }
    for (const f of R.fly) { f.t += dt * 1.6; const q = Math.min(1, f.t), e = q * q * (3 - 2 * q), X1 = x0 + f.i * 88; A.icon(g, L.kind, f.n, f.x + (X1 - f.x) * e, f.y + (74 - f.y) * e - Math.sin(q * Math.PI) * 90, 1.25 - .43 * e); }
    R.fly = R.fly.filter(f => f.t < 1);
    A.rr(g, 1640, 26, 240, 96, 48, 'rgba(255,255,255,.95)'); g.drawImage(A.starSpr, 1658, 36, 76, 76); g.fillStyle = '#24405e'; g.font = '900 58px "Toybox Round", sans-serif'; g.textAlign = 'left'; g.fillText(S.starsGot, 1748, 95);
    S.players.forEach((p, i) => { if (!p.power) return; const x = 1700 - i * 130, y = 200, r = 46; A.el(g, x, y, r + 12, r + 12, 'rgba(255,255,255,.9)'); g.strokeStyle = ['', '#5fc8ff', '#ffb703', '#7bd651', '#c07bff'][p.power]; g.lineWidth = 12; g.beginPath(); g.arc(x, y, r + 4, -Math.PI / 2, -Math.PI / 2 + TAU * p.powerT / sim.POWER_T); g.stroke(); A.el(g, x, y, r - 6, r - 6, g.strokeStyle); g.save(); g.translate(x, y); g.scale(.7, .7); A.powerIcon(g, p.power); g.restore(); });
    if (ptr.on && !S.ended) { g.globalAlpha = .75; A.el(g, ptr.x, ptr.y, 20, 20, '#fff'); A.el(g, ptr.x, ptr.y, 12, 12, '#ff7a59'); g.globalAlpha = 1; }
    if (R.endT >= 0) { for (let i = 0; i < 40; i++) { const y = (R.endT * (260 + i % 7 * 50) - i * 37) % 1200; if (y > 0) { g.save(); g.translate((i * 173) % 1920 + Math.sin(R.t * 3 + i) * 30, y); g.rotate(R.t * 3 + i); g.fillStyle = COL[i % 6]; g.fillRect(-11, -7, 22, 14); g.restore(); } } }
  }

  // ---------- the loop: small steps for the physics, a smaller picture when the TV is slow ----------
  let last = 0, sum = 0, cnt = 0; const SIZES = [1920, 1440, 1120, 896]; let size = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; padMenu();
    if (!S || document.hidden || G.mode === 'off') return;
    const dt = Math.min(1 / 30, Math.max(.001, raw));
    if (raw < .25) { sum += raw; if (++cnt === 90) { G.fps = Math.round(90 / sum); if (G.fps < 42 && size < 3) { size++; cv.width = SIZES[size]; cv.height = SIZES[size] * 9 / 16; } sum = cnt = 0; } }
    ptr.tap = Math.max(0, ptr.tap - dt);
    for (let r = 0; r < (G.speed || 1); r++) {
      const n = Math.ceil(dt / (1 / 60) - .05) || 1; R.t += dt;
      for (let i = 0; i < n; i++) S.step(S.players.map((_, j) => control(j)), dt / n);
      S.players.forEach((p, i) => { const tr = R.trail[i], q = tr[tr.length - 1]; if (!q || Math.hypot(p.x - q[0], p.y - q[1]) > 13) tr.push([p.x, p.y]); if (tr.length > 160) tr.splice(0, 40); });
      if (R.endT >= 0) R.endT += dt;
    }
    draw(dt);
    if (R.endT > (G.mode === 'demo' ? 5 : 4.2) && !R.told) { R.told = true; if (G.onEnd) G.onEnd(S); }
  }
  requestAnimationFrame(frame);
  window.TrilhoGame = G;
})();
