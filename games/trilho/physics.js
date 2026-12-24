// Turma do Trilho: the rules, with no drawing and no sound, so a test can play a level in a moment.
// Nobody loses: falling in the water means a bubble carries you back (and over the gap the second time).
(() => {
  const G = 2800, HW = 34;                       // half width of a hero
  const HEROES = {
    fox:   { pt: 'Faísca', en: 'Ember', run: 470, jump: 1150 },
    bear:  { pt: 'Bolota', en: 'Acorn', run: 410, jump: 1150, strong: 1 },
    bunny: { pt: 'Nuvem', en: 'Cloud', run: 420, jump: 1290 },
    otter: { pt: 'Pingo', en: 'Drip', run: 420, jump: 1150, swim: 1 },
  };
  const POWER_T = 11;

  function Sim(level, heroes, fx) {
    const S = { L: level, t: 0, players: [], got: 0, starsGot: 0, starsAll: level.stars.length, ended: false, fx: fx || (() => { }) };
    const grav = level.world === 'sky' ? .72 : 1, ice = level.world === 'snow';
    heroes.forEach((k, i) => S.players.push({ i, k, def: HEROES[k], x: 260 - i * 110, y: level.solids[0].y, vx: 0, vy: 0, face: 1, ground: true, run: 0, safe: { x: 260, y: level.solids[0].y }, falls: {}, power: 0, powerT: 0, bubble: null, on: null, idle: 0, trail: [], sq: 0 }));
    // the surfaces one can stand on
    const surfaces = () => level.solids.concat(level.plats.filter(p => p.w > 40));
    const wallAt = (x, y) => level.solids.find(s => x > s.x && x < s.x + s.w && y > s.y + 4) || level.rocks.find(r => !r.gone && x > r.x && x < r.x + r.w && y > r.y - r.h + 4 && y < r.y + 5);
    const under = (x, y, deep) => surfaces().find(s => x > s.x - 4 && x < s.x + s.w + 4 && s.y >= y - 6 && s.y <= y + deep) || level.rocks.find(r => !r.gone && x > r.x && x < r.x + r.w && Math.abs(r.y - r.h - y) < 8);

    function jump(p, v) { p.vy = -(v || p.def.jump); p.ground = false; p.on = null; p.sq = -.25; S.fx('jump', p); }
    function toBubble(p, x, y) { p.bubble = { t: 0, x0: p.x, y0: Math.min(p.y, 1060), x1: x, y1: y }; p.vx = p.vy = 0; p.on = null; S.fx('bubble', p); }

    function hero(p, c, dt) {
      p.powerT = Math.max(0, p.powerT - dt); if (!p.powerT) p.power = 0;
      p.sq *= Math.pow(.002, dt);
      if (p.bubble) {
        const b = p.bubble; b.t += dt / 1.5; const k = Math.min(1, b.t), e = k * k * (3 - 2 * k);
        p.x = b.x0 + (b.x1 - b.x0) * e; p.y = b.y0 + (b.y1 - b.y0) * e - Math.sin(k * Math.PI) * 260;
        if (k >= 1) { p.bubble = null; p.y = b.y1; p.ground = true; S.fx('pop', p); }
        return;
      }
      const top = p.def.run * (p.power === 4 ? 1.45 : 1), want = c.x * top;
      const grip = p.ground ? (ice ? 3.2 : 11) : 6;
      p.vx += (want - p.vx) * Math.min(1, grip * dt);
      if (Math.abs(c.x) > .2) p.face = Math.sign(c.x);
      const dir = Math.abs(c.x) > .3 ? Math.sign(c.x) : 0;
      let up = c.up;
      if (p.ground && dir && c.assist) {
        const ahead = p.x + dir * (HW + 40 + Math.abs(p.vx) * .05);
        if (wallAt(ahead, p.y - 20)) up = true;
        else if (!under(p.x + dir * 52, p.y, 140)) {        // an edge: jump if there is somewhere to land; if not, walk off when there is ground below, else wait
          const reach = p.def.run * 2 * p.def.jump / (G * grav) + 30;
          const land = surfaces().some(s => { const near = dir > 0 ? s.x - p.x : p.x - (s.x + s.w); return near > 0 && near < reach - 60 && s.y > p.y - 180; });
          if (land || p.power === 1) up = true; else if (c.assist > 1 && !under(p.x + dir * 52, p.y, 2000)) p.vx = 0;
        }
      }
      if (p.power === 1 && (c.up || (up && !p.ground))) { p.vy = Math.max(-430, p.vy - 5200 * dt); if (p.ground) { p.ground = false; p.on = null; } }
      else if (up && p.ground) jump(p);
      const wind = level.winds.find(w => Math.abs(p.x - w.x) < 95 && p.y > w.y - w.h && p.y <= w.y + 5);
      if (wind) { p.vy = Math.max(-560, p.vy - 6200 * dt); p.ground = false; p.on = null; }
      p.vy += G * grav * (p.power === 1 && p.vy > 0 ? .25 : 1) * dt;
      p.vy = Math.min(p.vy, 1500);
      // sideways
      if (p.on && p.on.dx) p.x += p.on.dx;
      let nx = p.x + p.vx * dt; const side = Math.sign(p.vx) * HW;
      const hit = wallAt(nx + side, p.y - 6) || wallAt(nx + side, p.y - 90);
      if (hit) {
        if (hit.h && (p.def.strong || p.power === 3)) { hit.gone = true; S.fx('smash', p, hit); for (let i = 0; i < 4; i++) level.stars.push({ x: hit.x + i * 45, y: hit.y - 120 - (i % 2) * 40, bonus: 1 }); }
        else { nx = p.x; p.vx = 0; }
      }
      p.x = Math.max(60, Math.min(level.width + 200, nx));
      // up and down
      const y0 = p.y; p.y += p.vy * dt; p.ground = false; p.on = null;
      if (p.vy >= 0) {
        let best = null, by = 1e9;
        for (const s of level.solids) if (p.x > s.x - HW * .7 && p.x < s.x + s.w + HW * .7 && y0 <= s.y + 14 && p.y >= s.y && s.y < by) { best = s; by = s.y; }
        for (const s of level.plats) if (s.w > 40 && p.x > s.x - 22 && p.x < s.x + s.w + 22 && y0 <= s.y + 6 && p.y >= s.y && s.y < by) { best = s; by = s.y; }
        for (const r of level.rocks) if (!r.gone && p.x > r.x - 20 && p.x < r.x + r.w + 20 && y0 <= r.y - r.h + 14 && p.y >= r.y - r.h && r.y - r.h < by) { best = r; by = r.y - r.h; }
        if (best) {
          if (p.vy > 500) { p.sq = .25; S.fx('land', p); }
          p.y = by; p.vy = 0; p.ground = true; p.on = best.raft ? best : null;
          if (level.solids.includes(best) && p.x > best.x + 70 && p.x < best.x + best.w - 70) p.safe = { x: p.x, y: by };
        }
      }
      if (p.def.swim && p.y > 960 && p.vy > 0 && !p.dip) { p.dip = 1; p.vy = -1330; S.fx('splash', p); }   // the otter hops off the water once
      if (p.ground) p.dip = 0;
      if (p.y > 1090) {
        S.fx('splash', p);
        const next = level.solids.find(s => s.x > p.safe.x + 10 && s.x > p.x - 60), key = next ? next.x : 0;
        p.falls[key] = (p.falls[key] || 0) + 1;
        if (p.falls[key] > 1 && next) toBubble(p, next.x + 90, next.y); else toBubble(p, p.safe.x, p.safe.y);
      }
      p.run += Math.abs(p.vx) * dt;
      for (const s of level.springs) if (p.vy >= 0 && Math.abs(p.x - s.x) < 72 && Math.abs(p.y - s.y) < 26) { s.t = S.t; jump(p, 1660 * Math.sqrt(grav)); S.fx('spring', p); }
      for (const s of level.snails) if (Math.abs(p.x - s.x) < 72 && p.vy > 0 && p.y > s.y - 100 && p.y < s.y - 20) { s.hit = S.t; jump(p, 1300 * Math.sqrt(grav)); S.fx('spring', p); }
      for (const b of level.buttons) if (!b.on && Math.abs(p.x - b.x) < 90 && Math.abs(p.y - b.y) < 60) { b.on = true; S.fx('button', p, b); }
      for (const q of level.powers) if (!q.got && Math.hypot(p.x - q.x, p.y - 60 - q.y) < 115) { q.got = true; p.power = q.k; p.powerT = POWER_T; S.fx('power', p, q); }
      for (const it of level.items) if (!it.got && Math.hypot(p.x - it.x, (p.y - it.y) * .9) < 105) { it.got = true; it.by = p; it.at = S.t; S.got++; S.fx('item', p, it); }
      const mag = p.power === 2 ? 430 : 0;
      for (const s of level.stars) if (!s.got) {
        const dx = p.x - s.x, dy = p.y - 60 - s.y, d = Math.hypot(dx, dy);
        if (d < 82) { s.got = true; S.starsGot++; S.fx('star', p, s); } else if (d < mag) { s.x += dx / d * 900 * dt; s.y += dy / d * 900 * dt; }
      }
    }

    S.step = (ctl, dt) => {
      S.t += dt;
      for (const p of level.plats) {
        if (p.raft) { const n = p.x0 + (1 - Math.cos(S.t * p.sp)) / 2 * p.span; p.dx = n - p.x; p.x = n; }
        if (p.bridge && p.w < p.full && level.buttons.some(b => b.p === p && b.on)) p.w = Math.min(p.full, p.w + 620 * dt);
      }
      for (const s of level.snails) s.x = s.x0 + Math.sin(S.t * .6 + s.t) * 90;
      S.players.forEach((p, i) => hero(p, ctl[i], dt));
      if (S.players.length > 1) {                            // a player left far behind is carried to the other one
        const [a, b] = S.players, lead = a.x > b.x ? a : b, late = lead === a ? b : a;
        if (lead.x - late.x > 1250 && !late.bubble && lead.ground) toBubble(late, lead.safe.x - 40, lead.safe.y);
      }
      if (!S.ended && S.players.some(p => p.ground && p.x > level.goal.x - 330)) { S.ended = true; S.fx('goal'); }
    };
    return S;
  }

  // A pretend player: walks to the next thing to find, then home. all=false just walks to the right.
  function brain(S, p, all) {
    const L = S.L; let tx = L.goal.x, up = false;
    if (all) {
      const it = L.items.filter(i => !i.got && i.x < p.x + 1100).sort((a, b) => a.x - b.x)[0];
      if (it) {
        tx = it.x;
        const high = p.y - it.y;
        if (p.ground) p.climb = high > 240; else if (p.vy < -1300) p.climb = false;   // decide on the ground, not in mid-air
        if (it.via !== null && p.climb) tx = it.via;
        if (it.via !== null && high > 40 && Math.abs(p.x - tx) < 190 && !L.springs.some(s => Math.abs(s.x - it.via) < 5)) up = true;
      }
    }
    const d = tx - p.x;
    return { x: Math.abs(d) < 25 ? 0 : Math.max(-1, Math.min(1, d / 90)), up, assist: 2 };
  }
  function play(w, l, heroes, all, maxT) {
    const S = Sim(TrilhoLevels.build(w, l), heroes), falls = { n: 0 }; S.fx = 0;
    const T = Sim(TrilhoLevels.build(w, l), heroes, k => { if (k === 'bubble') falls.n++; });
    while (!T.ended && T.t < (maxT || 180)) T.step(T.players.map(p => brain(T, p, all)), 1 / 60);
    return { ok: T.ended, t: Math.round(T.t), items: T.got + '/' + T.L.items.length, stars: T.starsGot + '/' + T.starsAll, falls: falls.n, x: Math.round(T.players[0].x), w: T.L.width };
  }
  window.TrilhoSim = { Sim, HEROES, brain, play, POWER_T };
})();
