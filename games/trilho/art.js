// Turma do Trilho: all the drawing. Big pictures (backgrounds, trees) are drawn once into small canvases
// and reused, so a weak TV only has to copy them. Everything here is original art made of simple shapes.
(() => {
  const TAU = Math.PI * 2;
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const lin = (g, y0, y1, ...cs) => { const f = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => f.addColorStop(i / (cs.length - 1), c)); return f; };
  const el = (g, x, y, rx, ry, c, a) => { if (c) g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, TAU); g.fill(); };
  const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const rr = (g, x, y, w, h, r, c) => { if (c) g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const starPath = (g, x, y, r, k = .5, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
  const glow = (r, c) => canvas(r * 2, r * 2, g => { const f = g.createRadialGradient(r, r, 0, r, r, r); f.addColorStop(0, c); f.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = f; g.fillRect(0, 0, r * 2, r * 2); });

  // ---------- worlds ----------
  const THEMES = {
    meadow: { sky: ['#3fa9f5', '#9adcff', '#fff3cf'], top: '#6fd44a', topD: '#3fa83a', hi: '#b6f27a', body: '#b9774a', bodyD: '#9a5c38', bit: '#d79a66', water: '#2f9fe0', foam: '#c9f2ff', decor: ['tree', 'flowers', 'bush', 'sunflower', 'flowers', 'fence'], confetti: ['#ff5f8f', '#ffd23f', '#7bd651'] },
    beach: { sky: ['#ff9e6b', '#ffd08a', '#fff2c9'], top: '#ffe08a', topD: '#eebd57', hi: '#fff4c4', body: '#e2a65c', bodyD: '#c98744', bit: '#f6cd8c', water: '#17b3bd', foam: '#dffcf5', decor: ['palm', 'castle', 'parasol', 'shell', 'palm', 'reeds'], confetti: ['#ff7a59', '#2ec4b6', '#ffe14d'] },
    forest: { sky: ['#1b1f52', '#3c3a86', '#7a5aa8'], top: '#3fae8a', topD: '#23745f', hi: '#8af0c0', body: '#4a3a63', bodyD: '#372a4d', bit: '#66548a', water: '#2a5fae', foam: '#9fd6ff', decor: ['bigtree', 'glowshroom', 'fern', 'lantern', 'glowshroom', 'bigtree'], confetti: ['#b7ff6a', '#7ff0ff', '#ffb3f0'] },
    snow: { sky: ['#3b5fae', '#8fb7ec', '#f6dcee'], top: '#ffffff', topD: '#c4ddf6', hi: '#ffffff', body: '#7f9fd0', bodyD: '#6483b8', bit: '#a5c0e6', water: '#4f8fd0', foam: '#eaf8ff', decor: ['pine', 'snowman', 'crystal', 'pine', 'igloo', 'crystal'], confetti: ['#ffffff', '#9fe0ff', '#ff8fb0'] },
    sky: { sky: ['#7b5fd6', '#f29ac8', '#ffe3b8'], top: '#ffffff', topD: '#ffc9e2', hi: '#ffffff', body: '#f3a9d2', bodyD: '#d98cc4', bit: '#ffd1e8', water: '#fff', foam: '#fff', decor: ['puff', 'balloon', 'starlamp', 'tower', 'puff', 'starlamp'], confetti: ['#ffe14d', '#ff8fd0', '#8fe3ff'] },
  };

  const SPR = {
    tree: [260, 330, (g) => { rr(g, 112, 190, 36, 140, 12, '#8a5a34'); rr(g, 112, 190, 14, 140, 8, '#a8713f'); [[130, 110, 100, '#3fa83a'], [70, 150, 62, '#3fa83a'], [190, 150, 62, '#3fa83a'], [120, 96, 78, '#5cc544'], [76, 140, 42, '#5cc544'], [104, 76, 40, '#86e05a']].forEach(a => el(g, a[0], a[1], a[2], a[2] * .9, a[3])); [[90, 90], [150, 70], [180, 130], [110, 150], [60, 150]].forEach(a => { el(g, a[0], a[1], 12, 12, '#ff4f5e'); el(g, a[0] - 4, a[1] - 4, 4, 4, '#ffb3b8'); }); }],
    bush: [220, 120, (g) => { [[60, 80, 55], [150, 76, 60], [105, 60, 58]].forEach(a => el(g, a[0], a[1], a[2], a[2] * .85, '#3fa83a')); [[60, 66, 36], [150, 60, 40], [105, 44, 38]].forEach(a => el(g, a[0], a[1], a[2], a[2] * .75, '#69cf4c')); [[50, 70], [100, 40], [150, 70], [170, 44]].forEach(a => el(g, a[0], a[1], 8, 8, '#ff8fd0')); }],
    flowers: [200, 110, (g) => { const r = rnd(7), C = ['#ff5f8f', '#ffd23f', '#fff', '#b388ff', '#ff8a3d']; for (let i = 0; i < 7; i++) { const x = 20 + i * 26, y = 30 + r() * 40; line(g, '#3fa83a', 6, x, 110, x + 4, y); el(g, x - 9, y + 30, 12, 5, '#5cc544', .6); for (let k = 0; k < 6; k++) el(g, x + 4 + Math.cos(k) * 12, y + Math.sin(k) * 12, 9, 9, C[i % 5]); el(g, x + 4, y, 8, 8, i % 5 === 1 ? '#ff8a00' : '#ffe14d'); } }],
    sunflower: [120, 260, (g) => { line(g, '#3fa83a', 10, 60, 260, 62, 70); el(g, 34, 180, 30, 12, '#5cc544', .5); el(g, 90, 150, 30, 12, '#5cc544', -.5); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; el(g, 62 + Math.cos(a) * 38, 62 + Math.sin(a) * 38, 20, 10, k % 2 ? '#ffc21a' : '#ffdc4a', a); } el(g, 62, 62, 28, 28, '#8a5a34'); el(g, 54, 58, 4, 5, '#3b2413'); el(g, 72, 58, 4, 5, '#3b2413'); g.strokeStyle = '#3b2413'; g.lineWidth = 4; g.beginPath(); g.arc(63, 65, 10, .3, 2.8); g.stroke(); }],
    fence: [240, 110, (g) => { rr(g, 0, 40, 240, 16, 8, '#e8d2a8'); rr(g, 0, 78, 240, 16, 8, '#d8bd8a'); for (let i = 0; i < 5; i++) { g.fillStyle = '#fff6e0'; g.beginPath(); g.moveTo(14 + i * 50, 110); g.lineTo(14 + i * 50, 26); g.lineTo(28 + i * 50, 8); g.lineTo(42 + i * 50, 26); g.lineTo(42 + i * 50, 110); g.fill(); } }],
    palm: [320, 380, (g) => { g.strokeStyle = '#a8713f'; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(150, 380); g.quadraticCurveTo(140, 220, 186, 110); g.stroke(); g.strokeStyle = '#c98f56'; g.lineWidth = 10; g.stroke(); [[-1.0, '#1f9c6a'], [-.2, '#2fbf7f'], [.5, '#1f9c6a'], [2.6, '#2fbf7f'], [3.3, '#1f9c6a'], [4.1, '#2fbf7f']].forEach(([a, c]) => { g.save(); g.translate(186, 104); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(80, -46, 140, 26); g.quadraticCurveTo(70, 0, 0, 12); g.fill(); g.restore(); }); el(g, 172, 124, 18, 18, '#7a4a28'); el(g, 204, 122, 18, 18, '#8f5a33'); }],
    castle: [220, 170, (g) => { rr(g, 20, 80, 180, 90, 8, '#eebd57'); rr(g, 6, 50, 60, 120, 8, '#f6cd74'); rr(g, 154, 50, 60, 120, 8, '#f6cd74'); rr(g, 80, 36, 60, 134, 8, '#ffdc8e'); [6, 30, 54, 154, 178, 202].forEach(x => rr(g, x - 2, 38, 14, 18, 3, '#f6cd74')); el(g, 110, 150, 20, 28, '#b9803a'); g.fillStyle = '#b9803a'; g.fillRect(90, 150, 40, 20); line(g, '#8a5a34', 5, 110, 36, 110, 2); poly(g, '#ff4f6d', 110, 2, 146, 12, 110, 24); }],
    parasol: [260, 260, (g) => { line(g, '#fff', 12, 130, 260, 130, 60); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff5f6d'; g.beginPath(); g.moveTo(130, 20); g.arc(130, 130, 122, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); g.closePath(); g.fill(); } el(g, 130, 16, 10, 10, '#ffd23f'); }],
    shell: [120, 80, (g) => { for (let i = -3; i <= 3; i++) { g.fillStyle = i % 2 ? '#ffb3c7' : '#ff8fae'; g.beginPath(); g.moveTo(60, 80); g.lineTo(60 + i * 15 - 9, 14 + Math.abs(i) * 9); g.lineTo(60 + i * 15 + 9, 14 + Math.abs(i) * 9); g.fill(); el(g, 60 + i * 15, 14 + Math.abs(i) * 9, 9, 9); } }],
    reeds: [160, 150, (g) => { for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? '#7fbf6a' : '#5fa655'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(80 + (i - 4) * 6, 150); g.quadraticCurveTo(80 + (i - 4) * 9, 80, 80 + (i - 4) * 18, 20 + Math.abs(i - 4) * 12); g.stroke(); } }],
    bigtree: [340, 520, (g) => { g.fillStyle = '#2a2145'; g.beginPath(); g.moveTo(90, 520); g.quadraticCurveTo(140, 420, 130, 200); g.lineTo(214, 200); g.quadraticCurveTo(204, 420, 262, 520); g.fill(); g.fillStyle = '#3a2f5e'; g.beginPath(); g.moveTo(120, 520); g.quadraticCurveTo(154, 420, 144, 200); g.lineTo(170, 200); g.quadraticCurveTo(166, 420, 170, 520); g.fill(); [[170, 130, 150, '#1f5a58'], [80, 180, 78, '#1f5a58'], [262, 180, 76, '#1f5a58'], [150, 106, 110, '#2b7a70'], [84, 160, 52, '#2b7a70'], [120, 80, 56, '#3fa08a']].forEach(a => el(g, a[0], a[1], a[2], a[2] * .8, a[3])); el(g, 172, 340, 20, 26, '#ffcf5a'); el(g, 172, 340, 12, 18, '#fff0a8'); }],
    glowshroom: [200, 180, (g) => { g.drawImage(glow(90, 'rgba(127,240,255,.5)'), 10, -10); [[70, 70, 58, '#6fe3ff', '#d6fbff'], [146, 110, 38, '#ff9be8', '#ffe0fa'], [28, 128, 24, '#b7ff6a', '#eaffc9']].forEach(([x, y, r, c, d]) => { rr(g, x - r * .22, y, r * .44, 180 - y, 8, '#efe6ff'); g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 6, r, r * .85, 0, Math.PI, TAU); g.fill(); el(g, x, y + 6, r, r * .2); [[-.5, -.2, .14], [.1, -.5, .18], [.55, -.2, .12]].forEach(q => el(g, x + q[0] * r, y + q[1] * r, r * q[2], r * q[2], d)); }); }],
    fern: [220, 130, (g) => { for (let i = -3; i <= 3; i++) { g.strokeStyle = i % 2 ? '#2f8f76' : '#46b894'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(110, 130); g.quadraticCurveTo(110 + i * 14, 40 + Math.abs(i) * 6, 110 + i * 32, 40 + Math.abs(i) * 22); g.stroke(); } }],
    lantern: [160, 260, (g) => { line(g, '#2a2145', 12, 40, 260, 40, 40, 100, 40); g.drawImage(glow(70, 'rgba(255,207,90,.75)'), 30, 30); line(g, '#2a2145', 5, 100, 40, 100, 66); rr(g, 78, 66, 44, 60, 14, '#ffb703'); rr(g, 86, 74, 28, 44, 10, '#fff0a8'); }],
    pine: [240, 360, (g) => { rr(g, 104, 300, 32, 60, 8, '#6b4a3a'); [[300, 116, '#2f7a78'], [230, 98, '#36908a'], [160, 78, '#43a69c']].forEach(([y, w, c], i) => { poly(g, c, 120, y - 130, 120 + w, y + 14, 120 - w, y + 14); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(120, y - 134); g.lineTo(120 + w * .55, y - 52); g.quadraticCurveTo(120 + w * .3, y - 66, 120 + w * .18, y - 44); g.quadraticCurveTo(120, y - 66, 120 - w * .2, y - 40); g.quadraticCurveTo(120 - w * .34, y - 66, 120 - w * .55, y - 52); g.fill(); }); }],
    snowman: [180, 240, (g) => { el(g, 90, 180, 66, 60, '#dcecfb'); el(g, 86, 174, 60, 54, '#fff'); el(g, 90, 90, 46, 44, '#dcecfb'); el(g, 87, 86, 42, 40, '#fff'); rr(g, 50, 40, 80, 14, 6, '#ff5f6d'); rr(g, 64, 6, 52, 40, 8, '#ff5f6d'); el(g, 76, 82, 5, 6, '#24405e'); el(g, 102, 82, 5, 6, '#24405e'); poly(g, '#ff9f1c', 88, 90, 124, 98, 88, 104); rr(g, 50, 122, 80, 18, 9, '#2ec4b6'); [160, 184].forEach(y => el(g, 90, y, 6, 6, '#24405e')); }],
    crystal: [180, 180, (g) => { [[50, 70, 24, '#7fd3ff', '#d6f4ff'], [98, 14, 32, '#9fb6ff', '#e4eaff'], [142, 90, 20, '#8ff0ee', '#e0fffd']].forEach(([x, y, w, c, d]) => { poly(g, c, x, y, x + w, y + 34, x + w * .7, 180, x - w * .7, 180, x - w, y + 34); poly(g, d, x, y, x - w, y + 34, x - w * .7, 180, x - w * .1, 180, x - w * .2, y + 38); }); }],
    igloo: [300, 180, (g) => { g.fillStyle = '#dcecfb'; g.beginPath(); g.arc(150, 176, 140, Math.PI, 0); g.fill(); g.strokeStyle = '#a9c8ea'; g.lineWidth = 5; [50, 95].forEach(r => { g.beginPath(); g.arc(150, 176, r + 30, Math.PI, 0); g.stroke(); }); for (let i = 1; i < 8; i++) { const a = Math.PI + i * Math.PI / 8; line(g, '#a9c8ea', 5, 150 + Math.cos(a) * 80, 176 + Math.sin(a) * 80, 150 + Math.cos(a) * 138, 176 + Math.sin(a) * 138); } g.fillStyle = '#ffcf5a'; g.beginPath(); g.arc(150, 180, 46, Math.PI, 0); g.fill(); }],
    puff: [260, 150, (g) => { [[70, 100, 56], [180, 100, 60], [125, 76, 70]].forEach(a => el(g, a[0], a[1], a[2], a[2] * .8, '#ffd9ec')); [[66, 88, 46], [176, 86, 50], [122, 62, 58]].forEach(a => el(g, a[0], a[1], a[2], a[2] * .75, '#fff')); }],
    balloon: [200, 330, (g) => { line(g, '#b9774a', 4, 70, 220, 78, 270); line(g, '#b9774a', 4, 130, 220, 122, 270); el(g, 100, 110, 94, 106, '#ff5f8f'); el(g, 100, 110, 62, 106, '#ffd23f'); el(g, 100, 110, 28, 106, '#5fc8ff'); poly(g, '#ff5f8f', 62, 206, 138, 206, 126, 226, 74, 226); rr(g, 68, 266, 64, 50, 12, '#c98f56'); rr(g, 64, 262, 72, 12, 6, '#8a5a34'); }],
    starlamp: [140, 260, (g) => { rr(g, 63, 90, 14, 170, 7, '#a77be0'); g.drawImage(glow(70, 'rgba(255,240,150,.8)'), 0, 0); g.fillStyle = '#ffd23f'; starPath(g, 70, 70, 46); g.fill(); g.fillStyle = '#fff3a8'; starPath(g, 70, 70, 26); g.fill(); }],
    tower: [220, 400, (g) => { rr(g, 60, 130, 100, 270, 12, '#e9d5ff'); rr(g, 60, 130, 34, 270, 12, '#fff'); poly(g, '#8a5fd6', 110, 6, 186, 140, 34, 140); poly(g, '#a77be0', 110, 6, 100, 140, 34, 140); rr(g, 50, 134, 120, 18, 9, '#ffd23f'); [200, 290].forEach(y => { rr(g, 92, y, 36, 52, 18, '#5b3fa6'); rr(g, 98, y + 6, 24, 40, 12, '#ffe08a'); }); }],
  };
  const sprites = {};
  const sprite = k => sprites[k] || (sprites[k] = canvas(SPR[k][0], SPR[k][1], SPR[k][2]));

  // a seamless strip of hills: whole waves only, so the right edge meets the left one
  function hills(g, w, h, base, amp, seed, fill) {
    const r = rnd(seed), a = [1, 2, 3, 5].map(n => [n, r() * TAU, amp / n]);
    const at = x => base - a.reduce((s, q) => s + Math.sin(x / w * TAU * q[0] + q[1]) * q[2], 0);
    g.fillStyle = fill; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 12) g.lineTo(x, at(x)); g.lineTo(w, h); g.fill();
    return at;
  }
  const wrap = (w, x, r, fn) => { fn(x); if (x - r < 0) fn(x + w); if (x + r > w) fn(x - w); };
  function peaks(g, w, h, n, seed, c, d, snow) {
    const r = rnd(seed);
    for (let i = 0; i < n; i++) { const px = (i + r() * .5) * w / n, ph = 200 + r() * 230, pw = ph * (.9 + r() * .3); wrap(w, px, pw, x => { poly(g, c, x, h - ph, x + pw, h, x - pw, h); poly(g, d, x, h - ph, x + pw, h, x + pw * .15, h); if (snow) poly(g, snow, x, h - ph, x + pw * .3, h - ph * .7, x + pw * .12, h - ph * .76, x - pw * .04, h - ph * .66, x - pw * .16, h - ph * .75, x - pw * .3, h - ph * .7); }); }
  }
  const cloud = (g, x, y, s, c) => [[-60, 0, 46], [0, -18, 62], [62, 0, 48], [0, 14, 70]].forEach(a => el(g, x + a[0] * s, y + a[1] * s, a[2] * s, a[2] * s * .62, c));

  const BG = {
    meadow(L) {
      L(.08, 420, (g, w, h) => { [[200, 120, 1.1], [760, 60, .8], [1240, 170, 1.2], [1650, 90, .9]].forEach(a => wrap(w, a[0], 160, x => cloud(g, x, a[1], a[2], 'rgba(255,255,255,.9)'))); }, 20);
      L(.18, 460, (g, w, h) => { const at = hills(g, w, h, 190, 60, 11, '#9fdc8a'); const r = rnd(5); for (let i = 0; i < 26; i++) { const x = r() * w; wrap(w, x, 40, q => { el(g, q, at(x) - 6, 26, 30, '#86c978'); }); } });
      L(.35, 380, (g, w, h) => { const at = hills(g, w, h, 170, 46, 23, lin(g, 80, h, '#7fd05c', '#4fb04a')); [380, 1380].forEach(x => { const y = at(x) + 6; rr(g, x - 60, y - 70, 120, 74, 6, '#fff1dc'); poly(g, '#e8604c', x - 78, y - 64, x, y - 124, x + 78, y - 64); rr(g, x - 16, y - 40, 32, 44, 6, '#8a5a34'); rr(g, x + 26, y - 50, 22, 22, 4, '#8fd3ff'); }); const r = rnd(9); for (let i = 0; i < 12; i++) { const x = r() * w; wrap(w, x, 60, q => { rr(g, q - 6, at(x) - 40, 12, 44, 4, '#7a5230'); el(g, q, at(x) - 64, 40, 46, '#3f9f42'); el(g, q - 8, at(x) - 74, 26, 28, '#5cb84c'); }); } });
    },
    beach(L) {
      L(.05, 620, (g, w, h) => { g.drawImage(glow(260, 'rgba(255,255,220,.9)'), 1120, 40); el(g, 1380, 300, 110, 110, '#fff6cf'); [[300, 130, 1.2], [900, 70, .9], [1700, 200, 1]].forEach(a => wrap(w, a[0], 160, x => cloud(g, x, a[1], a[2], 'rgba(255,235,220,.75)'))); }, -60);
      L(.12, 420, (g, w, h) => { [[360, 185, 230], [1120, 135, 170], [1660, 165, 210]].forEach(([x, ry, rx]) => wrap(w, x, rx, q => { g.fillStyle = '#c78bb0'; g.beginPath(); g.ellipse(q, 200, rx, ry, 0, Math.PI, TAU); g.fill(); })); g.fillStyle = lin(g, 196, h, '#58d0d0', '#1fa9b5'); g.fillRect(0, 196, w, h); g.fillStyle = 'rgba(255,250,220,.5)'; const r = rnd(4); for (let i = 0; i < 60; i++) rr(g, r() * w, 206 + r() * 200, 30 + r() * 70, 4, 2); [560, 1480].forEach((x, i) => { poly(g, '#fff', x, 90, x, 186, x - 60, 186); poly(g, i ? '#ff7a59' : '#ffd23f', x + 6, 70, x + 6, 186, x + 80, 186); poly(g, '#8a5a34', x - 70, 194, x + 90, 194, x + 60, 222, x - 44, 222); }); });
      L(.35, 260, (g, w, h) => { const at = hills(g, w, h, 130, 26, 31, lin(g, 60, h, '#ffe7a8', '#f0c66c')); const r = rnd(12); for (let i = 0; i < 9; i++) { const x = r() * w; wrap(w, x, 120, q => g.drawImage(sprite('palm'), q - 80, at(x) - 176, 160, 190)); } });
    },
    forest(L) {
      L(.04, 560, (g, w) => { const r = rnd(3); for (let i = 0; i < 120; i++) el(g, r() * w, r() * 480, 1 + r() * 2.4, 1 + r() * 2.4, 'rgba(255,255,255,.8)'); g.drawImage(glow(190, 'rgba(255,244,200,.55)'), 1260, -20); el(g, 1450, 170, 78, 78, '#fff4cf'); el(g, 1424, 150, 14, 14, '#eadfb0'); el(g, 1470, 196, 20, 20, '#eadfb0'); }, 0);
      const trees = (n, seed, c, ww) => (g, w, h) => { const r = rnd(seed); hills(g, w, h, h - 90, 24, seed, c); for (let i = 0; i < n; i++) { const x = (i + r() * .7) * w / n, t = ww * (.7 + r() * .6); wrap(w, x, 200, q => { g.fillStyle = c; g.beginPath(); g.moveTo(q - t * 1.5, h); g.quadraticCurveTo(q - t * .5, h * .7, q - t * .5, 0); g.lineTo(q + t * .5, 0); g.quadraticCurveTo(q + t * .5, h * .7, q + t * 1.6, h); g.fill(); line(g, c, t * .3, q, h * .4, q + t * 2, h * .24); el(g, q, 10, t * 3, 70, c); el(g, q + t * 2.2, h * .2, t * 1.4, 44, c); }); } };
      L(.14, 700, trees(9, 17, '#4b3f8a', 34), 60);
      L(.32, 760, trees(6, 29, '#33306e', 58), 40);
    },
    snow(L) {
      L(.05, 420, (g, w) => { [['rgba(140,255,214,.34)', 90], ['rgba(190,160,255,.32)', 160]].forEach(([c, y], k) => { g.fillStyle = c; g.beginPath(); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x / w * TAU * 2 + k) * 50); for (let x = w; x >= 0; x -= 20) g.lineTo(x, y + 130 + Math.sin(x / w * TAU * 2 + k) * 50 + Math.sin(x / w * TAU * 5) * 16); g.fill(); }); }, 20);
      L(.12, 480, (g, w, h) => peaks(g, w, h, 6, 8, '#a9c0ea', '#8ba6da', '#fff'));
      L(.32, 340, (g, w, h) => { const at = hills(g, w, h, 170, 46, 41, lin(g, 80, h, '#f4faff', '#c4daf4')); const r = rnd(6); for (let i = 0; i < 16; i++) { const x = r() * w; wrap(w, x, 90, q => g.drawImage(sprite('pine'), q - 50, at(x) - 138, 100, 150)); } });
    },
    sky(L) {
      L(.05, 640, (g, w, h) => { [['#ff8fa8', 300], ['#ffc27a', 276], ['#fff09a', 252], ['#a6f0b0', 228], ['#9cd4ff', 204], ['#c9a8ff', 180]].forEach(([c, r]) => { g.strokeStyle = c; g.globalAlpha = .55; g.lineWidth = 24; g.beginPath(); g.arc(1300, 620, r + 180, Math.PI, 0); g.stroke(); }); g.globalAlpha = 1; const q = rnd(2); for (let i = 0; i < 50; i++) { g.fillStyle = 'rgba(255,255,255,.85)'; starPath(g, q() * w, q() * 260, 3 + q() * 5, .4, 4); g.fill(); } }, 0);
      L(.14, 560, (g, w) => { [[260, 330, 1.7], [980, 240, 1.3], [1600, 350, 1.8]].forEach(a => wrap(w, a[0], 240, x => { g.drawImage(sprite('tower'), x - 84, a[1] - 230, 130, 236); g.drawImage(sprite('tower'), x + 4, a[1] - 170, 96, 176); cloud(g, x, a[1] + 20, a[2], '#f7b6da'); cloud(g, x, a[1], a[2] * .9, '#ffdff0'); })); }, 60);
      L(.35, 330, (g, w, h) => { const r = rnd(21); for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { const x = (i + r() * .4) * w / 12; wrap(w, x, 170, q => el(g, q, 150 + k * 80 + r() * 10, 130, 90, k ? '#fff0f8' : '#ffd0e6')); } });
    },
  };
  const bgs = {};
  function background(id) {
    if (bgs[id]) return bgs[id];
    const th = THEMES[id], layers = [];
    BG[id]((sp, h, draw, top) => layers.push({ sp, h, c: canvas(1920, h, draw), y: top === undefined ? null : top }));
    const sky = canvas(8, 1080, g => { g.fillStyle = lin(g, 0, 980, ...th.sky); g.fillRect(0, 0, 8, 1080); });
    const soil = canvas(320, 320, g => { g.fillStyle = th.body; g.fillRect(0, 0, 320, 320); const r = rnd(77); for (let i = 0; i < 9; i++) wrap(320, r() * 320, 50, x => el(g, x, 30 + i * 32, 26 + (i * 7) % 20, 10 + (i * 5) % 9, i % 2 ? th.bodyD : th.bit)); });
    return bgs[id] = { sky, layers, soil };
  }
  function drawBack(g, id, cx, cy) {
    const b = background(id);
    g.drawImage(b.sky, 0, 0, 1920, 1080);
    for (const l of b.layers) {
      const x = -(((cx * l.sp) % 1920) + 1920) % 1920, y = (l.y === null ? 990 - l.h : l.y) - cy * l.sp * .8;
      g.drawImage(l.c, Math.round(x), Math.round(y)); if (x < 0) g.drawImage(l.c, Math.round(x) + 1920, Math.round(y));
      if (l.y === null) { const b2 = Math.round(y) + l.h; if (b2 < 1080) { g.fillStyle = THEMES[id].topD; g.globalAlpha = .5; g.fillRect(0, b2, 1920, 1080 - b2); g.globalAlpha = 1; } }
    }
  }

  // ---------- the ground, islands, rafts, bridges ----------
  function fringe(g, th, x, y, w, x0, x1) {                 // the soft grass / sand / snow edge
    const a = Math.max(x, Math.floor((x0 - x) / 44) * 44 + x), b = Math.min(x + w, x1 + 44);
    [[th.topD, 12, 24], [th.top, 0, 22]].forEach(([c, dy, r]) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(a - 12, y + 14); g.quadraticCurveTo(a - 12, y - 6, a + 14, y - 6); g.lineTo(b - 14, y - 6); g.quadraticCurveTo(b + 12, y - 6, b + 12, y + 14);
      const n = Math.max(1, Math.round((b - a) / 44)), s = (b - a) / n;
      for (let i = n - 1; i >= 0; i--) g.quadraticCurveTo(a + (i + .5) * s, y + 14 + dy + r + (i % 2) * 10, a + i * s - (i ? 0 : 12), y + 14);
      g.fill();
    });
    g.fillStyle = th.hi; g.globalAlpha = .7; g.beginPath(); g.roundRect(a, y - 3, b - a, 6, 3); g.fill(); g.globalAlpha = 1;
  }
  function solid(g, id, s, x0, x1) {
    const th = THEMES[id], a = Math.max(s.x, x0 - 60), b = Math.min(s.x + s.w, x1 + 60);
    if (!th.pat || th.patG !== g) { th.pat = g.createPattern(background(id).soil, 'repeat'); th.patG = g; }
    g.fillStyle = th.pat; g.beginPath(); g.roundRect(a, s.y, b - a, 700, 20); g.fill();
    g.fillStyle = 'rgba(0,0,0,.14)'; if (a === s.x) g.fillRect(a, s.y + 20, 16, 660); if (b === s.x + s.w) g.fillRect(b - 16, s.y + 20, 16, 660);
    fringe(g, th, s.x, s.y, s.w, x0, x1);
  }
  const RAINBOW = ['#ff5f6d', '#ff9f1c', '#ffe14d', '#5fd36a', '#4fb3ff', '#a77be0'];
  function plat(g, id, p, t) {
    const th = THEMES[id];
    if (p.w < 2) return;
    if (p.bridge) {                                         // a rainbow bridge that grows
      const n = Math.floor(p.w / 40); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(p.x, p.y + 20, p.w, 8);
      for (let i = 0; i < n; i++) { rr(g, p.x + i * 40 + 2, p.y - 2, 36, 24, 8, RAINBOW[i % 6]); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(p.x + i * 40 + 8, p.y + 2, 24, 5); }
      return;
    }
    if (p.raft) {
      const y = p.y + Math.sin(t * 2.4) * 3;
      if (id === 'sky') { cloud(g, p.x + p.w / 2, y + 26, p.w / 210, '#ffc9e2'); cloud(g, p.x + p.w / 2, y + 16, p.w / 220, '#fff'); return; }
      if (id === 'snow') { poly(g, '#a9d4f5', p.x, y, p.x + p.w, y, p.x + p.w - 26, y + 44, p.x + 30, y + 44); rr(g, p.x - 4, y - 6, p.w + 8, 20, 10, '#fff'); return; }
      if (id === 'forest') { el(g, p.x + p.w / 2, y + 12, p.w / 2 + 8, 24, '#1f7a5c'); el(g, p.x + p.w / 2, y + 6, p.w / 2 + 4, 18, '#46c890'); el(g, p.x + p.w - 40, y - 4, 20, 14, '#ffb3f0'); el(g, p.x + p.w - 40, y - 10, 10, 10, '#fff'); return; }
      for (let i = 0; i < 6; i++) { rr(g, p.x + i * p.w / 6, y - 2, p.w / 6 - 3, 36, 14, i % 2 ? '#b9774a' : '#cf8f5c'); el(g, p.x + (i + .5) * p.w / 6 - 2, y + 8, 10, 4, 'rgba(255,255,255,.25)'); } rr(g, p.x, y + 8, p.w, 8, 4, '#f3dfb4'); return;
    }
    g.fillStyle = th.bodyD; g.beginPath(); g.moveTo(p.x + 6, p.y + 10); g.quadraticCurveTo(p.x + p.w * .2, p.y + 74, p.x + p.w * .46, p.y + 92); g.quadraticCurveTo(p.x + p.w * .8, p.y + 74, p.x + p.w - 6, p.y + 10); g.fill();
    g.fillStyle = th.body; g.beginPath(); g.moveTo(p.x + 6, p.y + 10); g.quadraticCurveTo(p.x + p.w * .2, p.y + 60, p.x + p.w * .4, p.y + 72); g.quadraticCurveTo(p.x + p.w * .6, p.y + 50, p.x + p.w * .7, p.y + 10); g.fill();
    fringe(g, th, p.x, p.y, p.w, p.x, p.x + p.w);
  }
  function water(g, id, cx, cy, t) {
    const th = THEMES[id], y = 985 - cy; if (y > 1080) return;
    const wave = (dy, amp, c, sp, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 60) g.lineTo(x, y + dy + Math.sin((x + cx) / k + t * sp) * amp); g.lineTo(1920, 1080); g.fill(); };
    if (id === 'sky') { for (let k = 0; k < 2; k++) { g.fillStyle = k ? '#fff' : '#ffd9ec'; const o = (cx + t * (k ? 14 : -10)) % 150; for (let x = -150; x < 2100; x += 150) el(g, x - o, y + 50 + k * 26, 110, 52); } return; }
    g.globalAlpha = .85; wave(-6, 7, th.foam, 1.4, 95); g.globalAlpha = .9; wave(4, 7, th.water, 1.4, 95); g.globalAlpha = .35; wave(34, 8, th.foam, -1, 140); g.globalAlpha = 1;
  }

  // ---------- the four heroes, drawn at their feet and facing right ----------
  const LOOK = {
    fox:   { c: '#ff8a3d', d: '#a9461a', l: '#fff1de', acc: '#19b5a5', ear: '#5a2a18' },
    bear:  { c: '#b47a4b', d: '#5f3a20', l: '#f1d3ac', acc: '#ff4f6d', ear: '#f1b9a0' },
    bunny: { c: '#d9c8ff', d: '#6a4fa8', l: '#ffffff', acc: '#ff6fb0', ear: '#ffb3d6' },
    otter: { c: '#8a6a5a', d: '#46302a', l: '#f2dcc6', acc: '#ffc21a', ear: '#5e463c' },
  };
  function hero(g, k, x, y, o) {
    const L = LOOK[k], t = o.t || 0, run = o.run || 0, air = o.air, mv = o.moving, s = (o.s || 1) * (o.giant ? 1.55 : 1), sq = o.sq || 0;
    const ph = run / 46, sw = mv && !air ? Math.sin(ph) : 0, bob = mv && !air ? -Math.abs(Math.cos(ph)) * 7 : Math.sin(t * 3) * 2;
    const dance = o.dance ? Math.sin(t * 9) : 0;
    g.save(); g.translate(x, y - (o.dance ? Math.abs(Math.sin(t * 9)) * 26 : 0)); g.scale((o.face || 1) * s * (1 + sq * .8), s * (1 - sq)); g.rotate(air ? Math.max(-.18, Math.min(.22, (o.vy || 0) / 5000)) : mv ? .06 : dance * .1);
    const parts = [], P = (c, fn) => parts.push([c, fn]), E = (c, ex, ey, rx, ry, a) => P(c, () => g.ellipse(ex, ey, rx, ry, a || 0, 0, TAU));
    const wag = Math.sin(t * 6 + ph) * .16;
    if (k === 'fox') { P(L.c, () => { g.moveTo(-14, -26); g.quadraticCurveTo(-70, -10 + wag * 40, -88, -62 + wag * 60); g.quadraticCurveTo(-92, -96 + wag * 60, -62, -88 + wag * 40); g.quadraticCurveTo(-50, -48, -14, -50); g.closePath(); }); }
    if (k === 'otter') P(L.c, () => { g.moveTo(-10, -20); g.quadraticCurveTo(-60, 4 + wag * 20, -92, -28 + wag * 80); g.quadraticCurveTo(-58, -30, -14, -48); g.closePath(); });
    if (k === 'bunny') E(L.l, -34, -32, 16, 15);
    if (k === 'bear') E(L.c, -32, -30, 12, 12);
    const f1 = sw * 20, f2 = -sw * 20, up1 = mv && !air ? Math.max(0, Math.cos(ph)) * 13 : 0, up2 = mv && !air ? Math.max(0, -Math.cos(ph)) * 13 : 0;
    E(L.d, -13 + f2 - (air ? 10 : 0), -9 - up2 + (air ? 6 : 0), 17, 11, air ? .5 : 0); E(L.c, 13 + f1 + (air ? 8 : 0), -9 - up1 - (air ? 4 : 0), 17, 11, air ? -.3 : 0);
    const arm = o.dance ? -2.2 + dance * .6 : air ? -1.9 : sw * .9;
    P(L.d, () => g.ellipse(-20 - Math.sin(arm) * 12, -52 + bob + Math.cos(arm) * 14 - 10, 10, 20, -arm - .3, 0, TAU));
    E(L.c, 0, -44 + bob, 33, 35);
    const hy = -100 + bob * 1.4;
    if (k === 'fox') { P(L.c, () => { g.moveTo(-34, hy - 18); g.lineTo(-26, hy - 66); g.lineTo(4, hy - 34); g.closePath(); }); P(L.c, () => { g.moveTo(14, hy - 34); g.lineTo(42, hy - 64); g.lineTo(46, hy - 16); g.closePath(); }); }
    if (k === 'bear') { E(L.c, -26, hy - 32, 16, 16); E(L.c, 36, hy - 32, 16, 16); }
    if (k === 'otter') { E(L.c, -30, hy - 24, 11, 11); E(L.c, 40, hy - 24, 11, 11); }
    if (k === 'bunny') { const fl = air ? -.5 : sw * .15; E(L.c, -18, hy - 62, 13, 38, -.2 + fl); E(L.c, 22, hy - 62, 13, 38, .14 + fl); }
    E(L.c, 6, hy, 48, 41);
    g.lineJoin = 'round'; g.strokeStyle = L.d; g.lineWidth = 10; for (const [, fn] of parts) { g.beginPath(); fn(); g.stroke(); }
    for (const [c, fn] of parts) { g.fillStyle = c; g.beginPath(); fn(); g.fill(); }
    // details
    if (k === 'fox') { el(g, -78, -82 + wag * 56, 15, 13, L.l, .5); poly(g, L.ear, -27, hy - 26, -23, hy - 52, -7, hy - 34); poly(g, L.ear, 22, hy - 34, 38, hy - 52, 40, hy - 24); }
    if (k === 'bear') { el(g, -26, hy - 32, 8, 8, L.ear); el(g, 36, hy - 32, 8, 8, L.ear); }
    if (k === 'bunny') { const fl = air ? -.5 : sw * .15; el(g, -18, hy - 62, 6, 27, L.ear, -.2 + fl); el(g, 22, hy - 62, 6, 27, L.ear, .14 + fl); }
    el(g, 6, -38 + bob, 21, 25, L.l);
    if (k === 'bear') { rr(g, -26, -46 + bob, 56, 34, 14, L.acc); el(g, 2, -30 + bob, 9, 9, '#ffe14d'); }
    if (k === 'otter') { rr(g, -30, -66 + bob, 24, 44, 10, L.acc); rr(g, 12, -66 + bob, 20, 44, 10, L.acc); }
    if (k === 'fox' || k === 'bunny') { const fx = -30 - (mv || air ? 22 : 6), fy = -62 + bob + Math.sin(t * 9) * 5; if (k === 'fox') poly(g, L.acc, -16, -72 + bob, fx - 14, fy - 6, fx - 6, fy + 14, -14, -56 + bob); rr(g, -28, -72 + bob, 60, 15, 8, L.acc); }
     el(g, 22 + Math.sin(arm) * 12, -54 + bob + Math.cos(arm) * 14 - 8, 9, 18, L.c, arm + .2);
    el(g, 26, hy + 14, 27, 20, L.l); if (k === 'fox') { el(g, 0, hy + 16, 22, 15, L.l, .3); }
    const blink = o.blink || (t * .31 + (o.seed || 0)) % 1 > .96 || o.dance === 2;
    [[6, 0], [36, 0]].forEach(([ex]) => { if (blink || o.dance) { g.strokeStyle = '#2b1a24'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(ex, hy + 1, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else { el(g, ex, hy - 4, 7.5, 10, '#2b1a24'); el(g, ex + 2.5, hy - 8, 3, 3.6, '#fff'); } });
    el(g, -10, hy + 14, 8, 5.5, 'rgba(255,110,130,.5)'); el(g, 30, hy + 7, 7, 5, '#2b1a24');
    if (o.dance || air) { g.fillStyle = '#8c2f3f'; g.beginPath(); g.arc(28, hy + 16, 9, 0, Math.PI); g.fill(); } else { g.strokeStyle = '#2b1a24'; g.lineWidth = 3.5; g.beginPath(); g.arc(28, hy + 13, 8, .3, 2.6); g.stroke(); }
    if (k === 'otter') line(g, 'rgba(255,255,255,.7)', 2.5, 44, hy + 14, 60, hy + 10); if (k === 'bunny') { el(g, -22, hy - 30, 12, 8, L.acc, .6); el(g, -2, hy - 36, 12, 8, L.acc, -.3); el(g, -12, hy - 32, 6, 6, '#fff'); }
    if (o.power === 1) { g.globalAlpha = .92; const fl = Math.sin(t * 24) * .4; [[-1.9, '#dff4ff'], [-2.5, '#fff']].forEach(([a, c]) => el(g, -24 + Math.cos(a + fl) * 36, -58 + Math.sin(a + fl) * 36, 40, 17, c, a + fl)); g.globalAlpha = 1; }
    if (o.power === 2) magnet(g, 46, -56 + bob, .55);
    if (o.power === 4) RAINBOW.forEach((c, i) => rr(g, -30 + f1 * .2, -5 - i * 1.5, 60, 4, 2, c));
    g.restore();
  }
  function magnet(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'butt'; g.strokeStyle = '#ff4f5e'; g.lineWidth = 22; g.beginPath(); g.arc(0, 0, 26, Math.PI * .9, Math.PI * .1); g.stroke(); g.fillStyle = '#ff4f5e'; g.fillRect(-37, 0, 22, 18); g.fillRect(15, 0, 22, 18); g.fillStyle = '#f4f6fa'; g.fillRect(-37, 18, 22, 16); g.fillRect(15, 18, 22, 16); g.restore(); }

  // ---------- things to find ----------
  const BABY = [['#ffd84a', '#ff9f1c'], ['#9fc3ff', '#5b7fd0'], ['#ff9fc0', '#d8588a'], ['#a8e67a', '#5aa83a'], ['#d0b0ff', '#8a62c8'], ['#ffb38a', '#d0703a']];
  function baby(g, x, y, i, t, s = 1, hop = 0) {            // a fluffy little chick, each in its own colour
    const [c, d] = BABY[i % 6]; g.save(); g.translate(x, y - Math.abs(Math.sin(t * 7 + i)) * hop); g.scale(s, s);
    el(g, -10, -4, 9, 5, '#ff8a1c'); el(g, 12, -4, 9, 5, '#ff8a1c'); el(g, 0, -34, 35, 34, d); el(g, 0, -35, 31, 30, c); el(g, 4, -24, 20, 17, 'rgba(255,255,255,.55)');
    el(g, -26, -32, 9, 15, d, .5 + Math.sin(t * 8 + i) * .3); line(g, d, 5, -2, -66, -8, -80); line(g, d, 5, 2, -66, 8, -78);
    el(g, 2, -42, 5, 7, '#2b1a24'); el(g, 22, -42, 5, 7, '#2b1a24'); el(g, 4, -45, 2, 2.5, '#fff'); el(g, 24, -45, 2, 2.5, '#fff'); poly(g, '#ff8a1c', 8, -34, 26, -32, 14, -23); g.restore();
  }
  const FRUIT = [
    g => { el(g, -9, 0, 22, 26, '#ff3f55'); el(g, 10, 0, 22, 26, '#ff5f6d'); line(g, '#7a4a28', 6, 0, -22, 4, -38); el(g, 16, -34, 15, 7, '#5cc544', -.4); el(g, 14, -8, 5, 8, '#ffb3b8', .4); },
    g => { g.strokeStyle = '#d99a00'; g.lineWidth = 27; g.lineCap = 'round'; g.beginPath(); g.arc(4, -22, 32, .4, 2.5); g.stroke(); g.strokeStyle = '#ffdc3a'; g.lineWidth = 20; g.stroke(); },
    g => { g.fillStyle = '#ff3f6d'; g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(-44, -6, -22, -22); g.quadraticCurveTo(0, -32, 22, -22); g.quadraticCurveTo(44, -6, 0, 32); g.fill(); for (let i = 0; i < 7; i++) el(g, -16 + (i % 4) * 11, -8 + (i >> 2) * 15, 2.5, 4, '#ffe9a0'); poly(g, '#5cc544', -24, -24, -8, -26, 0, -38, 8, -26, 24, -24, 0, -14); },
    g => { [[-15, -8], [15, -8], [0, -8], [-8, 8], [8, 8], [0, 22]].forEach(a => { el(g, a[0], a[1], 13, 13, '#8a4fd6'); el(g, a[0] - 4, a[1] - 4, 4, 4, '#d0b0ff'); }); line(g, '#7a4a28', 6, 0, -18, 3, -36); el(g, 16, -28, 15, 8, '#5cc544', -.3); },
    g => { g.fillStyle = '#2f9f4a'; g.beginPath(); g.arc(0, -14, 42, 0, Math.PI); g.fill(); g.fillStyle = '#ff5f6d'; g.beginPath(); g.arc(0, -14, 33, 0, Math.PI); g.fill(); [-16, 0, 16].forEach(x => el(g, x, -2, 3, 5, '#2b1a24')); },
    g => { el(g, 0, 0, 30, 29, '#ff9a1c'); el(g, -9, -9, 9, 7, '#ffd08a', -.6); el(g, 9, -30, 15, 7, '#5cc544', -.3); },
  ];
  const bubble = canvas(150, 150, g => { el(g, 75, 75, 70, 70, 'rgba(255,255,255,.22)'); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 6; g.beginPath(); g.arc(75, 75, 70, 0, TAU); g.stroke(); el(g, 48, 42, 17, 10, 'rgba(255,255,255,.9)', -.7); });
  function flower(g, x, y, i, k, t) {                       // k 0 = asleep bud, 1 = wide open
    const C = ['#ff5f8f', '#ffb703', '#7f9bff', '#ff7a59', '#c07bff', '#4fc8e0'][i % 6];
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 2 + i) * .04); line(g, '#2f9a48', 11, 0, 0, -4, -50, 0, -96); el(g, -24, -34, 24, 10, '#4fc05a', .5); el(g, 24, -50, 24, 10, '#4fc05a', -.5); g.translate(0, -104);
    if (k < 1) { el(g, 0, -10, 20 + 8 * k, 28, '#8f98a8'); el(g, -6, -10, 9, 24, '#aeb6c4'); poly(g, '#2f9a48', -22, 6, 0, 22, 22, 6, 0, -6); if (!k) { g.strokeStyle = '#59606e'; g.lineWidth = 3.5; [-8, 8].forEach(q => { g.beginPath(); g.arc(q, -10, 5, 0, Math.PI); g.stroke(); }); } }
    if (k > 0) { g.scale(k, k); for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + t * .15; el(g, Math.cos(a) * 42, Math.sin(a) * 42, 29, 17, C, a); } el(g, 0, 0, 30, 30, '#fff0a0'); el(g, -9, -4, 4, 6, '#2b1a24'); el(g, 10, -4, 4, 6, '#2b1a24'); g.strokeStyle = '#2b1a24'; g.lineWidth = 4; g.beginPath(); g.arc(1, 4, 9, .2, 2.9); g.stroke(); } g.restore();
  }
  function item(g, kind, it, t) {
    const k = it.got ? Math.min(1, (t - it.at) * 2.5) : 0, y = it.y;
    if (kind === 'bloom') { flower(g, it.x, y + 4, it.n, k * (1 + Math.sin(k * Math.PI) * .3), t); return; }
    if (it.got) return;
    const b = Math.sin(t * 2.4 + it.n) * 8;
    if (kind === 'friends') baby(g, it.x, y - 28 + b, it.n, t, .95); else { g.save(); g.translate(it.x, y - 66 + b); g.scale(1.15, 1.15); FRUIT[it.n % 6](g); g.restore(); }
    g.drawImage(bubble, it.x - 75, y - 138 + b);
  }
  function icon(g, kind, n, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); if (kind === 'friends') baby(g, 0, 38, n, 0); else if (kind === 'feed') FRUIT[n % 6](g); else { const C = ['#ff5f8f', '#ffb703', '#7f9bff', '#ff7a59', '#c07bff', '#4fc8e0'][n % 6]; for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; el(g, Math.cos(a) * 24, Math.sin(a) * 24, 17, 11, C, a); } el(g, 0, 0, 16, 16, '#fff0a0'); } g.restore(); }

  function power(g, q, t) {
    if (q.got) return; const y = q.y + Math.sin(t * 3) * 8; g.save(); g.translate(q.x, y); const r = 56 + Math.sin(t * 5) * 3;
    el(g, 0, 0, r + 8, r + 8, '#fff'); el(g, 0, 0, r, r, ['', '#5fc8ff', '#ffd23f', '#7bd651', '#c07bff'][q.k]); powerIcon(g, q.k); g.restore();
  }
  function powerIcon(g, k) {
    if (k === 1) { [[-1, 1], [1, 1]].forEach(([d]) => { el(g, d * 22, -6, 26, 13, '#fff', d * -.5); el(g, d * 18, 10, 19, 10, '#e4f6ff', d * -.2); }); }
    if (k === 2) magnet(g, 0, -2, .85);
    if (k === 3) { poly(g, '#fff', 0, -40, 28, -8, 12, -8, 12, 32, -12, 32, -12, -8, -28, -8); }
    if (k === 4) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-32, -18); g.lineTo(-4, -18); g.quadraticCurveTo(4, 2, 34, 6); g.lineTo(34, 20); g.lineTo(-32, 20); g.fill(); RAINBOW.slice(0, 4).forEach((c, i) => { g.fillStyle = c; g.fillRect(-32, 20 + i * 4, 66, 4); }); }
  }
  const starSpr = canvas(80, 80, g => { g.fillStyle = '#e08a00'; starPath(g, 40, 43, 36, .52); g.fill(); g.fillStyle = '#ffd23f'; starPath(g, 40, 40, 33, .52); g.fill(); g.fillStyle = '#fff3a8'; starPath(g, 37, 37, 17, .52); g.fill(); });
  const star = (g, s, t) => { const w = Math.abs(Math.cos(t * 2.2 + s.x * .01)) * .5 + .5; g.drawImage(starSpr, s.x - 30 * w, s.y - 30, 60 * w, 60); };

  function spring(g, s, t) { const k = s.t !== undefined && t - s.t < .35 ? Math.sin((t - s.t) / .35 * Math.PI) * .5 : 0; g.save(); g.translate(s.x, s.y); g.scale(1 + k * .4, 1 - k); rr(g, -22, -46, 44, 48, 14, '#fff1de'); g.fillStyle = '#ff4f6d'; g.beginPath(); g.ellipse(0, -40, 78, 52, 0, Math.PI, TAU); g.fill(); el(g, 0, -40, 78, 13, '#d9304f'); [[-42, -62, 12], [0, -74, 15], [42, -62, 12]].forEach(a => el(g, a[0], a[1], a[2], a[2] * .8, '#fff')); el(g, -9, -24, 4, 6, '#2b1a24'); el(g, 11, -24, 4, 6, '#2b1a24'); g.restore(); }
  function rock(g, r, id) { if (r.gone) return; const snow = id === 'snow'; g.fillStyle = snow ? '#9fbce6' : '#8f8aa0'; g.beginPath(); g.moveTo(r.x - 6, r.y + 4); g.quadraticCurveTo(r.x - 4, r.y - r.h, r.x + 40, r.y - r.h); g.lineTo(r.x + r.w - 34, r.y - r.h); g.quadraticCurveTo(r.x + r.w + 8, r.y - r.h + 6, r.x + r.w + 6, r.y + 4); g.fill(); g.fillStyle = snow ? '#fff' : '#b5b0c6'; g.beginPath(); g.ellipse(r.x + r.w * .45, r.y - r.h + 14, r.w * .36, 14, 0, 0, TAU); g.fill(); line(g, snow ? '#7f9fd0' : '#6d687e', 5, r.x + 70, r.y - 66, r.x + 84, r.y - 44, r.x + 76, r.y - 22); }
  function button(g, b) { const k = b.on ? 12 : 0; rr(g, b.x - 74, b.y - 14, 148, 18, 9, '#5b6478'); rr(g, b.x - 54, b.y - 40 + k * 1.6, 108, 32 - k, 16, b.on ? '#5fd36a' : '#ff4f6d'); rr(g, b.x - 42, b.y - 36 + k * 1.6, 60, 8, 4, 'rgba(255,255,255,.5)'); }
  function wind(g, w, t) { g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(w.x - 88, w.y - w.h, 176, w.h, 60); g.fill(); for (let i = 0; i < 7; i++) { const k = ((t * .8 + i / 7) % 1), y = w.y - k * w.h; g.strokeStyle = 'rgba(255,255,255,' + (.8 * Math.sin(k * Math.PI)).toFixed(2) + ')'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(w.x + Math.sin(i * 2.4) * 46, y, 22, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } }
  function snail(g, s, t) { const f = Math.cos(t * .6 + s.t) > 0 ? 1 : -1, k = s.hit && t - s.hit < .4 ? Math.sin((t - s.hit) / .4 * Math.PI) * .4 : 0; g.save(); g.translate(s.x, s.y); g.scale(f * (1 + k * .3), 1 - k); rr(g, -52, -22, 112, 24, 12, '#ffd9a0'); rr(g, 36, -56, 24, 48, 12, '#ffd9a0'); line(g, '#ffd9a0', 6, 42, -54, 36, -76); line(g, '#ffd9a0', 6, 54, -54, 60, -76); el(g, 36, -78, 7, 7, '#2b1a24'); el(g, 60, -78, 7, 7, '#2b1a24'); el(g, -8, -48, 42, 40, '#8a4fd6'); [30, 19, 8].forEach((r, i) => el(g, -6 + i * 2, -47 + i, r, r, i % 2 ? '#8a4fd6' : '#c79bff')); g.strokeStyle = '#a8642a'; g.lineWidth = 3.5; g.beginPath(); g.arc(52, -36, 6, .2, 2.6); g.stroke(); g.restore(); }

  // ---------- what waits at the end ----------
  function goal(g, kind, x, y, k, t) {                      // k 0..1 = how happy the ending already is
    g.save(); g.translate(x, y);
    if (kind === 'friends') {                               // a mushroom house with an open door
      rr(g, -120, -230, 240, 234, 40, '#fff1de'); rr(g, -120, -230, 60, 234, 40, '#ffe0c0');
      g.fillStyle = '#ff5f6d'; g.beginPath(); g.moveTo(-220, -200); g.quadraticCurveTo(-200, -440, 0, -450); g.quadraticCurveTo(200, -440, 220, -200); g.quadraticCurveTo(0, -150, -220, -200); g.fill();
      [[-110, -280, 34], [0, -370, 42], [110, -290, 36], [-20, -240, 24]].forEach(a => el(g, a[0], a[1], a[2], a[2] * .85, '#fff'));
      rr(g, -48, -134, 96, 138, [48, 48, 0, 0], '#8a5a34'); rr(g, -38, -122, 76, 126, [38, 38, 0, 0], k ? '#ffe08a' : '#5a3a20'); rr(g, 66, -140, 40, 40, 20, '#ffe08a'); rr(g, -106, -140, 40, 40, 20, '#ffe08a');
    } else if (kind === 'bloom') {                          // an old tree that fills with blossom
      g.fillStyle = '#8a5a4a'; g.beginPath(); g.moveTo(-70, 4); g.quadraticCurveTo(-26, -90, -40, -260); g.lineTo(44, -260); g.quadraticCurveTo(26, -90, 78, 4); g.fill(); line(g, '#8a5a4a', 26, -20, -220, -130, -330); line(g, '#8a5a4a', 26, 20, -220, 130, -340);
      [[0, -370, 130], [-130, -330, 92], [130, -340, 96], [-60, -430, 84], [70, -430, 84]].forEach((a, i) => { el(g, a[0], a[1], a[2], a[2] * .8, '#7fbf7a'); if (k > 0) { g.globalAlpha = k; el(g, a[0], a[1], a[2] * (1 + Math.sin(t * 2 + i) * .02), a[2] * .82, i % 2 ? '#ff9fc8' : '#ffb9d8'); g.globalAlpha = 1; } });
      if (k > .3) for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 40 + i * 11; flowerDot(g, Math.cos(a) * r, -370 + Math.sin(a) * r * .55, 15 * k); }
      [-22, 22].forEach(q => { if (k > .5) { g.strokeStyle = '#3b2413'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(q, -146, 10, Math.PI, 0); g.stroke(); } else line(g, '#3b2413', 6, q - 10, -146, q + 10, -146); }); g.strokeStyle = '#3b2413'; g.lineWidth = 6; g.beginPath(); g.arc(0, -124, 16, .2, 2.9); g.stroke();
    } else {                                                // the hungry giant, soft and friendly
      const m = k > 0 && k < 1 ? Math.abs(Math.sin(t * 10)) : 0, b = Math.sin(t * 2) * 6;
      el(g, -80, -8, 64, 22, '#4a3fa0'); el(g, 80, -8, 64, 22, '#4a3fa0'); el(g, 0, -190 + b, 190, 200, '#6a5fd8'); el(g, -10, -200 + b, 170, 180, '#8278ee'); el(g, 0, -130 + b, 120, 118, '#c9c4ff');
      [-1, 1].forEach(d => { poly(g, '#ffe08a', d * 70, -366 + b, d * 128, -426 + b, d * 118, -338 + b); el(g, d * 192, -160 + b + d * Math.sin(t * 3) * 6, 38, 76, '#6a5fd8', d * -.3); el(g, d * 56, -270 + b, 34, 38, '#fff'); el(g, d * 56 - 10, -264 + b, 16, 19, '#2b1a24'); el(g, d * 56 - 4, -272 + b, 6, 7, '#fff'); el(g, d * 108, -214 + b, 22, 13, 'rgba(255,120,170,.6)'); });
      g.fillStyle = '#5a2350'; g.beginPath(); if (k >= 1) { g.arc(0, -206 + b, 44, 0, Math.PI); } else g.ellipse(0, -186 + b, 40, 18 + m * 34, 0, 0, TAU); g.fill(); el(g, 0, (k >= 1 ? -172 : -174 + m * 16) + b, 22, 9, '#ff7a9a'); [-16, 16].forEach(q => rr(g, q - 7, (k >= 1 ? -206 : -204 - m * 30) + b, 14, 14, 4, '#fff'));
    }
    g.restore();
  }
  function flowerDot(g, x, y, r) { for (let j = 0; j < 5; j++) el(g, x + Math.cos(j * 1.26) * r * .7, y + Math.sin(j * 1.26) * r * .7, r * .5, r * .5, '#fff'); el(g, x, y, r * .4, r * .4, '#ffd23f'); }

  // the plants along the way: chosen once per level, always the same for the same level
  function decorate(L) {
    const th = THEMES[L.world], r = rnd(1000 + L.w * 97 + L.l * 13), out = [];
    for (const s of L.solids) for (let x = s.x + 70 + r() * 60; x < s.x + s.w - 70; x += 150 + r() * 210) {
      const k = th.decor[Math.floor(r() * th.decor.length)], c = SPR[k], z = .75 + r() * .4;
      if (Math.abs(x - L.goal.x) < 360 || x + c[0] * z / 2 > s.x + s.w || x - c[0] * z / 2 < s.x) continue;
      out.push({ k, x, y: s.y + 6, w: c[0] * z, h: c[1] * z });
    }
    return out;
  }
  const decor = (g, d) => g.drawImage(sprite(d.k), d.x - d.w / 2, d.y - d.h, d.w, d.h);
  const fire = glow(34, 'rgba(210,255,120,.95)');
  function ambient(g, id, cx, t) {
    const N = id === 'snow' ? 46 : 20;
    for (let i = 0; i < N; i++) {
      const a = i * 137.5, sp = 20 + i % 5 * 12;
      if (id === 'snow') { const x = ((a * 7 - cx * .8 + Math.sin(t + i) * 30) % 1980 + 1980) % 1980 - 30, y = (a * 5 + t * (50 + sp)) % 1100; el(g, x, y, 3 + i % 4, 3 + i % 4, 'rgba(255,255,255,.9)'); }
      else if (id === 'forest') { const x = ((a * 9 - cx * .7 + Math.sin(t * .7 + i) * 60) % 1980 + 1980) % 1980 - 30, y = 300 + (a * 3) % 560 + Math.sin(t * .9 + i * 2) * 40; g.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * 1.5 + i)); g.drawImage(fire, x - 34, y - 34); g.globalAlpha = 1; }
      else if (id === 'sky') { if (i > 14) continue; const x = ((a * 9 - cx * .5) % 1980 + 1980) % 1980 - 30; g.fillStyle = 'rgba(255,255,255,' + (.3 + .6 * Math.abs(Math.sin(t * 2 + i))).toFixed(2) + ')'; starPath(g, x, 120 + (a * 4) % 640, 9 + i % 3 * 4, .35, 4); g.fill(); }
      else if (i < 9) { const x = ((a * 11 - cx * .75 + t * sp * (id === 'beach' ? 1.4 : .8)) % 2040 + 2040) % 2040 - 60, y = 160 + (a * 3) % 460 + Math.sin(t * 2 + i) * 26, f = Math.abs(Math.sin(t * (id === 'beach' ? 5 : 11) + i)); if (id === 'beach') { g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 26, y - 14 * f); g.quadraticCurveTo(x - 10, y - 12, x, y); g.quadraticCurveTo(x + 10, y - 12, x + 26, y - 14 * f); g.stroke(); } else { const c = ['#ff8fd0', '#ffd23f', '#fff', '#8fb6ff'][i % 4]; el(g, x - 9 * f, y - 4, 10 * f + 2, 13, c, -.3); el(g, x + 9 * f, y - 4, 10 * f + 2, 13, c, .3); el(g, x, y, 3, 11, '#4a3a2a'); } }
    }
  }
  window.TrilhoArt = { THEMES, RAINBOW, background, drawBack, solid, plat, water, hero, baby, item, icon, power, powerIcon, star, starSpr, starPath, bubble, spring, rock, button, wind, snail, goal, decorate, decor, ambient, FRUIT, el, rr };
})();
