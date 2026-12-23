// Pequeno Chef: all the drawing (kitchen, food, tools). No game rules here; index.html calls window.CozArt.
// Made for a weak TV GPU: the kitchen is painted once on its own canvas, and anything detailed is painted once
// into a small canvas ("sprite") and then only copied each frame. No blur filters, no canvas shadows.
(() => {
  const TAU = Math.PI * 2;
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(+r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this;
  };
  // ---------- helpers ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;   // same picture every time
  const mix = (c1, c2, t) => { const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    const ch = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
    return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1); };
  const lit = (c, t) => mix(c, '#ffffff', t), dark = (c, t) => mix(c, '#4a1c06', t);
  const paint = (c, fill, stroke, lw) => { if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.lineWidth = lw || 6; c.strokeStyle = stroke; c.stroke(); } };
  const circ = (c, x, y, r, f, s, lw) => { c.beginPath(); c.arc(x, y, r, 0, TAU); paint(c, f, s, lw); };
  const ell = (c, x, y, rx, ry, f, s, lw, rot) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); paint(c, f, s, lw); };
  const rrect = (c, x, y, w, h, r, f, s, lw) => { c.beginPath(); c.roundRect(x, y, w, h, r); paint(c, f, s, lw); };
  const poly = (c, pts, f, s, lw) => { c.beginPath(); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); paint(c, f, s, lw); };
  const stops = (g, a) => { a.forEach((k, i) => g.addColorStop(i / (a.length - 1), k)); return g; };
  const lin = (c, x0, y0, x1, y1, ...a) => stops(c.createLinearGradient(x0, y0, x1, y1), a);
  const rad = (c, x, y, r, ...a) => stops(c.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r * 1.05), a);
  const at = (c, x, y, s, fn, rot) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); fn(c); c.restore(); };
  // a shiny ball: light top-left, warm shadow bottom-right
  const ball = (c, x, y, rx, ry, col, shine = 1) => { c.save(); c.translate(x, y); c.scale(1, ry / rx);
    circ(c, 0, 0, rx, rad(c, 0, 0, rx, lit(col, .45), col, dark(col, .32)));
    if (shine) ell(c, -rx * .38, -rx * .45, rx * .22, rx * .12, '#ffffff' + (shine > .6 ? 'bb' : '55'), null, 0, -.6); c.restore(); };
  const star = (c, x, y, r, f) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); paint(c, f); };

  const cache = new Map();
  function sprite(key, w, h, fn) {
    let s = cache.get(key);
    if (!s) { s = document.createElement('canvas'); s.width = Math.ceil(w); s.height = Math.ceil(h); fn(s.getContext('2d')); cache.set(key, s); }
    return s;
  }
  const soft = col => sprite('soft' + col, 128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, col + 'ff'); g.addColorStop(.5, col + '99'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  function blob(c, x, y, rx, ry, col, a) { const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(soft(col), x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = o; }
  const shadow = (c, x, y, rx, ry, a = .45) => blob(c, x, y, rx, ry, '#4a2008', a);
  // wood with a little grain
  function wood(c, x, y, w, h, r, col, seed) {
    const R = seeded(seed || 7); c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip();
    c.fillStyle = lin(c, x, y, x, y + h, lit(col, .18), col, dark(col, .12)); c.fillRect(x, y, w, h);
    c.lineWidth = 3; for (let i = 0; i < h / 13; i++) { const yy = y + R() * h, x0 = x + R() * w * .6, l = w * (.2 + R() * .5);
      c.strokeStyle = R() < .5 ? dark(col, .3) + '55' : lit(col, .4) + '55'; c.beginPath(); c.moveTo(x0, yy); c.bezierCurveTo(x0 + l * .3, yy - 6, x0 + l * .6, yy + 7, x0 + l, yy); c.stroke(); }
    c.restore();
  }

  // ---------- ingredients (drawn in a -60..60 box) ----------
  const wheat = (c, x, y) => { c.strokeStyle = '#c98a1c'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 22); c.lineTo(x, y - 14); c.stroke();
    for (let i = 0; i < 4; i++) { ell(c, x - 7, y - 12 + i * 9, 4, 8, '#f2b632', null, 0, -.6); ell(c, x + 7, y - 12 + i * 9, 4, 8, '#f2b632', null, 0, .6); } ell(c, x, y - 20, 4, 8, '#f2b632'); };
  const I = (label_pt, label_en, col, kind, fn) => ({ label: { pt: label_pt, en: label_en }, col, kind, draw(c, x, y, s, rot) { at(c, x, y, s, fn, rot); } });
  const ING = {
    farinha: I('Farinha', 'Flour', '#fbf3e2', 'powder', c => {
      c.beginPath(); c.moveTo(-42, -36); c.quadraticCurveTo(-52, 10, -44, 54); c.quadraticCurveTo(0, 62, 44, 54); c.quadraticCurveTo(52, 10, 42, -36); c.closePath(); paint(c, lin(c, -50, 0, 50, 0, '#fff7e6', '#f1dfbd', '#c9a871'));
      ell(c, 0, -36, 42, 12, '#d9bd8b'); ell(c, 0, -38, 36, 10, '#fffdf7'); ball(c, 0, -44, 26, 12, '#fffaf0', 0);
      circ(c, 0, 14, 27, '#ff7a59'); circ(c, 0, 14, 22, '#fff6e0'); wheat(c, 0, 14); }),
    acucar: I('Açúcar', 'Sugar', '#ffffff', 'powder', c => {
      rrect(c, -40, -30, 80, 86, 18, lin(c, -40, 0, 40, 0, '#eaf7ff', '#b9e0fa', '#8cc3ea')); rrect(c, -33, -6, 66, 55, 12, '#ffffff');
      [[-20, 6], [4, 0], [-8, 24], [14, 22]].forEach(([x, y]) => { rrect(c, x - 9, y, 20, 20, 4, lin(c, x, y, x + 12, y + 20, '#ffffff', '#cfe3f3')); });
      rrect(c, -36, -48, 72, 22, 8, lin(c, 0, -48, 0, -26, '#ff9ec4', '#e8558e')); rrect(c, -33, -24, 9, 66, 5, '#ffffffaa'); }),
    ovo: I('Ovo', 'Egg', '#ffd23f', 'egg', c => {
      const egg = (x, y, r, col) => { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.moveTo(0, -42); c.bezierCurveTo(26, -42, 34, 34, 0, 36); c.bezierCurveTo(-34, 34, -26, -42, 0, -42); paint(c, rad(c, 0, 0, 42, '#ffffff', col, dark(col, .3))); ell(c, -10, -18, 6, 11, '#ffffffcc', null, 0, .3); c.restore(); };
      egg(-22, 6, -.25, '#f3c79a'); egg(20, 10, .2, '#ffedd6'); }),
    leite: I('Leite', 'Milk', '#ffffff', 'liquid', c => {
      c.beginPath(); c.moveTo(-16, -56); c.lineTo(16, -56); c.lineTo(16, -36); c.quadraticCurveTo(36, -22, 36, 0); c.lineTo(36, 46); c.quadraticCurveTo(36, 58, 24, 58); c.lineTo(-24, 58); c.quadraticCurveTo(-36, 58, -36, 46); c.lineTo(-36, 0); c.quadraticCurveTo(-36, -22, -16, -36); c.closePath();
      paint(c, lin(c, -36, 0, 36, 0, '#ffffff', '#f3f8ff', '#b9cde4'), '#a9c2dc', 3);
      rrect(c, -20, -64, 40, 16, 6, lin(c, 0, -64, 0, -48, '#5fb2ff', '#2a7fd6')); rrect(c, -36, 4, 72, 34, 0, '#4aa3f0'); ell(c, -6, 20, 12, 9, '#fff'); ell(c, 14, 24, 7, 5, '#fff'); rrect(c, -28, -8, 7, 58, 4, '#ffffffcc'); }),
    agua: I('Água', 'Water', '#8fd4ff', 'liquid', c => {
      c.lineWidth = 9; c.strokeStyle = '#a9dcf5'; c.beginPath(); c.arc(38, 4, 20, -1.3, 1.5); c.stroke();
      c.beginPath(); c.moveTo(-34, -48); c.lineTo(36, -48); c.lineTo(40, 48); c.quadraticCurveTo(38, 58, 26, 58); c.lineTo(-26, 58); c.quadraticCurveTo(-38, 58, -40, 48); c.closePath(); paint(c, '#dff4ffcc', '#8cc9ea', 4);
      c.beginPath(); c.moveTo(-36, -14); c.quadraticCurveTo(-16, -22, 2, -14); c.quadraticCurveTo(20, -6, 38, -14); c.lineTo(38, 46); c.quadraticCurveTo(36, 54, 26, 54); c.lineTo(-26, 54); c.quadraticCurveTo(-36, 54, -37, 46); c.closePath(); paint(c, lin(c, 0, -14, 0, 54, '#8fdcff', '#3a9fe8'));
      rrect(c, -28, -38, 8, 80, 4, '#ffffffbb'); circ(c, 10, 12, 5, '#ffffff88'); circ(c, 20, 30, 4, '#ffffff88'); }),
    sal: I('Sal', 'Salt', '#ffffff', 'powder', c => {
      c.beginPath(); c.moveTo(-24, -26); c.lineTo(24, -26); c.lineTo(34, 50); c.quadraticCurveTo(0, 62, -34, 50); c.closePath(); paint(c, lin(c, -34, 0, 34, 0, '#ffffff', '#e9f1f8', '#aebfd0'), '#9fb2c4', 3);
      c.beginPath(); c.moveTo(-29, 12); c.lineTo(29, 12); c.lineTo(33, 48); c.quadraticCurveTo(0, 58, -33, 48); c.closePath(); paint(c, '#ffffff');
      c.beginPath(); c.arc(0, -26, 27, Math.PI, 0); c.closePath(); paint(c, lin(c, -27, 0, 27, 0, '#f4f8fb', '#b8c6d2', '#7f909f')); [-12, 0, 12].forEach(x => circ(c, x, -38 + Math.abs(x) * .3, 3, '#4b5863'));
      c.fillStyle = '#4a86c4'; c.font = '900 26px "Toybox Round", sans-serif'; c.textAlign = 'center'; c.fillText('S', 0, 8); }),
    fermento: I('Fermento', 'Yeast', '#e2bf7c', 'powder', c => {
      c.save(); c.rotate(-.08); poly(c, [[-38, -50], [38, -50], [42, 52], [-42, 52]], lin(c, -40, -50, 40, 52, '#ffe48f', '#ffc53d', '#d99213'));
      for (let i = 0; i < 9; i++) { rrect(c, -38 + i * 8.6, -56, 5, 10, 2, '#e0a22a'); } circ(c, 0, 4, 26, '#fff7df'); [[-9, 6, 9], [8, 0, 11], [5, 14, 8], [-4, -6, 7]].forEach(b => ball(c, b[0], b[1], b[2], b[2], '#e2bf7c', 0)); poly(c, [[-34, -46], [-22, -46], [-28, 46], [-38, 46]], '#ffffff55'); c.restore(); }),
    chocolate: I('Chocolate', 'Chocolate', '#5e2f16', 'solid', c => {
      c.save(); c.rotate(-.12); rrect(c, -46, -48, 92, 96, 8, '#3d1c0b'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = -42 + i * 29, y = -44 + j * 29; rrect(c, x, y, 26, 26, 4, lin(c, x, y, x + 26, y + 26, '#a5643a', '#6b3a1e', '#4a2510')); rrect(c, x + 5, y + 5, 16, 16, 3, '#7d4726'); }
      poly(c, [[-50, 14], [-34, 20], [-18, 12], [0, 20], [18, 12], [34, 20], [50, 14], [50, 54], [-50, 54]], lin(c, 0, 14, 0, 54, '#ff6d9d', '#d93a72')); rrect(c, -30, 30, 60, 12, 6, '#ffd6e4'); c.restore(); }),
    manteiga: I('Manteiga', 'Butter', '#ffe57a', 'solid', c => {
      ell(c, 0, 34, 58, 16, lin(c, 0, 20, 0, 50, '#ffffff', '#b9cbe0')); ell(c, 0, 30, 48, 10, '#dfe9f3');
      poly(c, [[-40, -6], [-20, -26], [44, -26], [26, -6]], '#fff6bd'); poly(c, [[26, -6], [44, -26], [44, 12], [26, 32]], '#e0b43a'); rrect(c, -40, -6, 66, 38, 3, lin(c, 0, -6, 0, 32, '#ffec92', '#ffd650')); c.strokeStyle = '#e8c04a'; c.lineWidth = 2; [-22, -4, 12].forEach(x => { c.beginPath(); c.moveTo(x, -4); c.lineTo(x, 30); c.stroke(); }); rrect(c, -36, -2, 40, 6, 3, '#ffffffaa'); }),
  };

  // ---------- vegetables ----------
  const VEG = {
    alface: { col: '#7cd65a', label: { pt: 'Alface', en: 'Lettuce' } }, tomate: { col: '#ff4a3d', label: { pt: 'Tomate', en: 'Tomato' } },
    pepino: { col: '#5fbf4a', label: { pt: 'Pepino', en: 'Cucumber' } }, cenoura: { col: '#ff9a2e', label: { pt: 'Cenoura', en: 'Carrot' } },
  };
  function ruffle(c, x, y, rx, ry, rot, col) {   // one wavy lettuce leaf
    c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
    for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU, k = 1 + .08 * Math.sin(a * 11); c.lineTo(Math.cos(a) * rx * k, Math.sin(a) * ry * k); }
    c.closePath(); paint(c, rad(c, 0, 0, rx, lit(col, .5), col, mix(col, '#1d6b1a', .55)), '#3f9a2c', 2);
    c.strokeStyle = '#eaffd0bb'; c.lineWidth = 3; c.beginPath(); c.moveTo(-rx * .8, 0); c.lineTo(rx * .7, 0); for (let i = -1; i < 3; i++) { c.moveTo(i * rx * .25, 0); c.lineTo(i * rx * .25 + rx * .2, -ry * .55); c.moveTo(i * rx * .25, 0); c.lineTo(i * rx * .25 + rx * .2, ry * .55); } c.stroke(); c.restore();
  }
  const VEGFN = {
    alface(c) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ruffle(c, Math.cos(a) * 40, Math.sin(a) * 30, 46, 32, a, i % 2 ? '#6ecb4c' : '#93e06f'); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .4; ruffle(c, Math.cos(a) * 17, Math.sin(a) * 13, 30, 22, a, '#b9f08e'); } ball(c, 0, 0, 17, 14, '#e2ffc0', 0); },
    tomate(c) { ball(c, 0, 4, 58, 53, '#f23a2c'); ell(c, 24, 28, 22, 9, '#ff8a6a55', null, 0, -.6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ell(c, Math.cos(a) * 17, -42 + Math.sin(a) * 7, 17, 5.5, i % 2 ? '#3fa02c' : '#57bb3e', null, 0, a * .6); } rrect(c, -4, -62, 8, 20, 4, '#2f7a22'); },
    pepino(c) { c.rotate(-.18); rrect(c, -92, -29, 184, 58, 29, lin(c, 0, -29, 0, 29, '#8fe070', '#43a332', '#1f6a1a')); c.strokeStyle = '#c4f5a866'; c.lineWidth = 4; [-14, -2, 10].forEach(y => { c.beginPath(); c.moveTo(-76, y); c.lineTo(76, y); c.stroke(); }); for (let i = 0; i < 9; i++) circ(c, -70 + i * 17, (i % 3) * 13 - 12, 2.6, '#e4ffd2'); rrect(c, -66, -22, 90, 7, 4, '#ffffff77'); },
    cenoura(c) { c.rotate(-.2); for (let i = 0; i < 5; i++) ell(c, -96, (i - 2) * 9, 30, 6, i % 2 ? '#3fa02c' : '#6cc94c', null, 0, (i - 2) * -.28); c.beginPath(); c.moveTo(-72, -27); c.bezierCurveTo(20, -26, 80, -8, 98, 2); c.bezierCurveTo(80, 12, 20, 28, -72, 27); c.quadraticCurveTo(-86, 0, -72, -27); paint(c, lin(c, 0, -27, 0, 27, '#ffc06a', '#ff8a1e', '#c95a06')); c.strokeStyle = '#d4640c99'; c.lineWidth = 3; [[-50, -16, 14], [-22, 6, 14], [8, -12, 10], [38, 4, 8]].forEach(l => { c.beginPath(); c.moveTo(l[0], l[1]); c.quadraticCurveTo(l[0] + 4, l[1] + l[2] / 2, l[0], l[1] + l[2]); c.stroke(); }); },
  };
  // cut = 0..1: how much has been sliced away from the left
  function drawVeg(c, k, x, y, s, cut) { const im = sprite('veg' + k + s, 280 * s, 220 * s, q => at(q, 140 * s, 110 * s, s, VEGFN[k])), w = im.width, off = Math.floor(w * (.12 + .76 * (cut || 0))) * (cut ? 1 : 0);
    if (w - off > 2) c.drawImage(im, off, 0, w - off, im.height, x - w / 2 + off, y - im.height / 2, w - off, im.height); }
  const PIECE = {
    alface(c) { ruffle(c, 0, 0, 33, 22, 0, '#7fd85e'); },
    tomate(c) { c.beginPath(); c.arc(0, -8, 27, 0, Math.PI); c.closePath(); paint(c, '#d9281b'); c.beginPath(); c.arc(0, -7, 22, 0, Math.PI); c.closePath(); paint(c, '#ff7462'); [[-11, 0], [0, 5], [11, 0]].forEach(p => { ell(c, p[0], p[1], 5, 6, '#ff9d7a'); ell(c, p[0], p[1], 2, 3, '#ffe9a0'); }); },
    pepino(c) { circ(c, 0, 0, 24, '#2f8a26'); circ(c, 0, 0, 20, rad(c, 0, 0, 20, '#f6ffe9', '#d2f3b8', '#a9dd8c')); for (let i = 0; i < 6; i++) ell(c, Math.cos(i * 1.05) * 10, Math.sin(i * 1.05) * 10, 4, 2, '#f7ffe0', null, 0, i * 1.05); },
    cenoura(c) { circ(c, 0, 0, 20, '#e06f0c'); circ(c, 0, 0, 17, rad(c, 0, 0, 17, '#ffc476', '#ff9a34', '#f07d14')); star(c, 0, 0, 10, '#ffd08a'); },
  };
  function stamp(c, key, fn, x, y, a, s) { const im = sprite(key, 96, 96, q => at(q, 48, 48, 1, fn)); c.save(); c.translate(x, y); if (a) c.rotate(a); c.scale(s, s); c.drawImage(im, -48, -48); c.restore(); }
  const drawPiece = (c, k, x, y, a, s) => stamp(c, 'pc' + k, PIECE[k], x, y, a, s);

  // ---------- toppings ----------
  const topFn = {
    tomate(c) { circ(c, 1, 3, 29, '#7a1a0855'); circ(c, 0, 0, 28, '#d9281b'); circ(c, 0, 0, 24, rad(c, 0, 0, 24, '#ff9a84', '#ff5b48', '#e63a2a')); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ell(c, Math.cos(a) * 13, Math.sin(a) * 13, 7, 5, '#ff8d72', null, 0, a); ell(c, Math.cos(a) * 13, Math.sin(a) * 13, 3, 2, '#ffe9a0', null, 0, a); } },
    cogumelo(c) { c.beginPath(); c.moveTo(-30, 4); c.bezierCurveTo(-30, -34, 30, -34, 30, 4); c.quadraticCurveTo(20, 10, 9, 5); c.lineTo(11, 26); c.quadraticCurveTo(0, 32, -11, 26); c.lineTo(-9, 5); c.quadraticCurveTo(-20, 10, -30, 4); paint(c, lin(c, 0, -26, 0, 28, '#fff3df', '#f0d9b8'), '#a87a4c', 4); c.beginPath(); c.arc(0, 2, 14, Math.PI * 1.1, -.1 * Math.PI); c.strokeStyle = '#b98e62'; c.lineWidth = 5; c.stroke(); },
    azeitona(c) { circ(c, 1, 3, 19, '#00000033'); c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.arc(0, 0, 7, 0, TAU, true); paint(c, rad(c, 0, 0, 18, '#7a7288', '#35303f', '#17131c')); c.strokeStyle = '#ffffff88'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 13, 3.5, 4.6); c.stroke(); },
    pimento(c) { c.lineCap = 'round'; const p = () => { c.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, r = 22 + 4 * Math.cos(a * 4); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }; p(); c.lineWidth = 11; c.strokeStyle = '#1f8a24'; c.stroke(); p(); c.lineWidth = 7; c.strokeStyle = '#4fd048'; c.stroke(); p(); c.lineWidth = 2; c.strokeStyle = '#c8ffb0'; c.stroke(); },
    milho(c) { [[-11, -8], [8, -11], [-3, 8], [15, 7], [-17, 9]].forEach(p => { c.save(); c.translate(p[0], p[1]); c.rotate(p[0]); rrect(c, -8, -9, 16, 18, 7, rad(c, 0, 0, 10, '#fff3a0', '#ffd02a', '#e09a08')); c.restore(); }); },
    queijo(c) { poly(c, [[-18, -8], [-4, -18], [20, -12], [6, -1]], '#fff8cf'); poly(c, [[-18, -8], [6, -1], [6, 20], [-18, 12]], '#ffe27a'); poly(c, [[6, -1], [20, -12], [20, 8], [6, 20]], '#e8b93c'); ell(c, -8, 5, 4, 4, '#e8bd45'); },
    pao(c) { rrect(c, -18, -15, 36, 32, 7, '#a8662a'); rrect(c, -15, -14, 30, 26, 6, rad(c, 0, 0, 20, '#ffe2ab', '#f0b765', '#cf8a3a')); [[-6, -4], [6, 2], [-2, 6], [8, -7]].forEach(p => circ(c, p[0], p[1], 2, '#b9762f')); },
    ovo(c) { ell(c, 1, 3, 29, 22, '#00000022'); ell(c, 0, 0, 28, 21, lin(c, 0, -20, 0, 20, '#ffffff', '#e6e9ee')); ball(c, 0, 0, 14, 12, '#ffb81f'); },
  };
  const TOPS = {}; Object.entries({ tomate: ['Tomate', 'Tomato'], cogumelo: ['Cogumelo', 'Mushroom'], azeitona: ['Azeitona', 'Olive'], pimento: ['Pimento', 'Pepper'], milho: ['Milho', 'Corn'], queijo: ['Queijo', 'Cheese'], pao: ['Tostas', 'Croutons'], ovo: ['Ovo', 'Egg'] })
    .forEach(([k, l]) => { TOPS[k] = { label: { pt: l[0], en: l[1] }, draw: (c, x, y, s, a) => stamp(c, 'top' + k, topFn[k], x, y, a || 0, s) }; });

  const ICING = { rosa: ['#ff7dbd', { pt: 'Morango', en: 'Strawberry' }], choc: ['#6e3a1c', { pt: 'Chocolate', en: 'Chocolate' }], baun: ['#fff1d8', { pt: 'Baunilha', en: 'Vanilla' }], azul: ['#62bdff', { pt: 'Mirtilo', en: 'Blueberry' }] };
  const SPR = { arco: { cols: ['#ff3d6e', '#2f9bff', '#ffd21f', '#2fcf62', '#9a5bff', '#ffffff'], label: { pt: 'Arco-íris', en: 'Rainbow' } },
    choc: { cols: ['#3d1c0b', '#7d4726', '#fff1d8'], label: { pt: 'Chocolate', en: 'Chocolate' } },
    estrelas: { cols: ['#ffd21f', '#ffffff', '#ff9ec4'], star: true, label: { pt: 'Estrelas', en: 'Stars' } } };
  function sprinkle(c, sp) { if (sp.star) { star(c, sp.x + 1, sp.y + 2, 11, '#00000033'); star(c, sp.x, sp.y, 11, sp.c); return; }
    c.save(); c.translate(sp.x, sp.y); c.rotate(sp.a); rrect(c, -10, -2, 21, 7, 3.5, '#00000030'); rrect(c, -10, -4, 20, 7, 3.5, sp.c); rrect(c, -7, -3, 10, 2, 1, '#ffffff88'); c.restore(); }

  // ---------- donut, cupcake, pizza ----------
  const DOUGH = '#f6e0b4', GOLD = '#d98a34';
  const wavy = (c, x, y, r, seed, amp) => { for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, rr = r * (1 + amp * Math.sin(a * 7 + seed) + amp * .6 * Math.sin(a * 4 + seed * 2)); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); };
  function drawDonut(c, d) {
    const b = d.bake || 0, col = mix(DOUGH, GOLD, b), x = d.x, y = d.y, r = d.r * (1 + .06 * b), h = r * (.34 - .04 * b), tt = d.icingT == null ? 1 : d.icingT;
    const g = c.createRadialGradient(x, y, h, x, y, r); g.addColorStop(0, dark(col, .38)); g.addColorStop(.3, lit(col, .15)); g.addColorStop(.55, lit(col, .32)); g.addColorStop(.85, col); g.addColorStop(1, dark(col, .4));
    circ(c, x, y, r, g);
    if (b > .4) { c.globalAlpha = (b - .4) * 1.2; c.lineWidth = r * .05; c.strokeStyle = '#ffe3ad'; c.beginPath(); c.arc(x, y, r * .955, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    if (d.icing && tt > .05) { const R = r * (.4 + .45 * tt), seed = d.x * .05 + d.y;
      c.beginPath(); wavy(c, x, y + r * .045, R, seed, .035); paint(c, dark(d.icing, .35));
      c.beginPath(); wavy(c, x, y, R, seed, .035); const gi = c.createRadialGradient(x, y, h, x, y, R); gi.addColorStop(0, dark(d.icing, .22)); gi.addColorStop(.35, d.icing); gi.addColorStop(.62, lit(d.icing, .3)); gi.addColorStop(1, dark(d.icing, .1)); paint(c, gi);
      c.lineCap = 'round'; c.strokeStyle = '#ffffffb0'; c.lineWidth = r * .07; c.beginPath(); c.arc(x, y, R * .8, 3.5, 4.5); c.stroke(); c.beginPath(); c.arc(x, y, R * .8, 4.75, 4.85); c.stroke();
      c.strokeStyle = '#ffffff50'; c.lineWidth = r * .05; c.beginPath(); c.arc(x, y, R * .78, .5, 1.2); c.stroke(); }
    (d.spr || []).forEach(sp => sprinkle(c, sp));
    c.globalCompositeOperation = 'destination-out'; circ(c, x, y, h, '#000'); c.globalCompositeOperation = 'source-over';
    c.lineWidth = r * .05; c.strokeStyle = dark(col, .35); c.beginPath(); c.arc(x, y, h, 0, TAU); c.stroke();
  }
  function drawPaper(c, d) {
    const x = d.x, y = d.y, r = d.r, t = y - r * .1, b = y + r * .95; c.beginPath(); c.moveTo(x - r * .72, b);
    for (let i = 0; i <= 16; i++) c.lineTo(x - r * 1.04 + i / 16 * r * 2.08, t + (i % 2 ? -r * .07 : r * .03)); c.lineTo(x + r * .72, b); c.quadraticCurveTo(x, b + r * .13, x - r * .72, b); c.closePath();
    paint(c, lin(c, x - r, 0, x + r, 0, lit(d.paper, .45), d.paper, dark(d.paper, .28)));
    for (let i = -4; i < 4; i++) { const a = i / 4, e = (i + .5) / 4; poly(c, [[x + a * r * 1.03, t], [x + e * r * 1.03, t], [x + e * r * .72, b + r * .05], [x + a * r * .72, b + r * .05]], '#ffffff38'); }
  }
  function drawCupcake(c, d, part) {   // part: undefined = all, 'food' = without the paper cup
    const x = d.x, y = d.y, r = d.r, b = d.bake || 0, tt = d.icingT == null ? 1 : d.icingT;
    if (d.fill > 0) { const col = mix(d.batter, dark(d.batter, .3), b), h = r * (.12 + .3 * d.fill + .26 * b), w = r * (.96 + .1 * b);
      c.beginPath(); c.ellipse(x, y - r * .06, w, h, 0, Math.PI, 0); c.ellipse(x, y - r * .06, w * .92, r * .3, 0, 0, Math.PI); c.closePath(); paint(c, rad(c, x, y - r * .3, r * 1.1, lit(col, .4), col, dark(col, .35)));
      if (b > .6) [[-.4, -.42], [.1, -.5], [.5, -.35], [-.1, -.3]].forEach(p => ell(c, x + p[0] * r, y + p[1] * r, r * .05, r * .03, dark(col, .45))); }
    if (d.icing && tt > .02) { const n = 4, top = Math.max(1, Math.ceil(n * tt));
      for (let i = 0; i < top; i++) { const w = r * (1.06 - i * .25), yy = y - r * (.48 + i * .3), hh = r * .29;
        ell(c, x, yy + r * .07, w, hh, dark(d.icing, .3)); ell(c, x, yy, w, hh, lin(c, x - w, yy - hh, x + w, yy + hh, lit(d.icing, .55), d.icing, dark(d.icing, .22)));
        c.lineCap = 'round'; c.lineWidth = r * .05; c.strokeStyle = dark(d.icing, .22) + '88'; for (let j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(x + (j * .32 - .1) * w, yy + hh * .75); c.quadraticCurveTo(x + (j * .32 + .06) * w, yy, x + (j * .3 + .16) * w, yy - hh * .5); c.stroke(); }
        ell(c, x - w * .5, yy - hh * .25, w * .16, hh * .16, '#ffffff99', null, 0, -.3); }
      if (tt >= 1) { c.strokeStyle = '#5c8a2c'; c.lineWidth = r * .045; c.beginPath(); c.moveTo(x, y - r * 1.72); c.quadraticCurveTo(x + r * .04, y - r * 1.95, x + r * .2, y - r * 2.02); c.stroke(); ball(c, x, y - r * 1.62, r * .19, r * .18, '#e8203f'); } }
    (d.spr || []).forEach(sp => sprinkle(c, sp));
    if (part !== 'food') drawPaper(c, d);
  }
  function drawPizza(c, p) {
    const x = p.x, y = p.y, r = p.r, b = p.bake || 0, crust = mix(DOUGH, GOLD, b), R = seeded(91);
    const g = c.createRadialGradient(x, y, r * .78, x, y, r); g.addColorStop(0, dark(crust, .28)); g.addColorStop(.35, lit(crust, .28)); g.addColorStop(.7, crust); g.addColorStop(1, dark(crust, .42));
    c.beginPath(); wavy(c, x, y, r * .985, 1, .006); paint(c, g); circ(c, x, y, r * .86, lit(mix(DOUGH, GOLD, b * .4), .15));
    if (b > .3) for (let i = 0; i < 26; i++) { const a = R() * TAU, rr = r * (.89 + R() * .07); blob(c, x + Math.cos(a) * rr, y + Math.sin(a) * rr, 8 + R() * 14, 6 + R() * 8, '#7a3d10', (b - .3) * .9); }
    if (p.sauceCv) c.drawImage(p.sauceCv, x - r, y - r, r * 2, r * 2);
    const ch = p.cheese || [], m = Math.max(0, (b - .25) / .75), k = r / 275;
    if (m > 0) { ch.forEach(q => blob(c, q.x, q.y, 34 * k, 28 * k, '#ffd45e', m * .75)); ch.forEach((q, i) => { if (i % 7 === 0) blob(c, q.x, q.y, 22 * k, 16 * k, '#c9701c', m * .55); }); }
    c.globalAlpha = 1 - m * .75; ch.forEach((q, i) => { c.save(); c.translate(q.x, q.y); c.rotate(q.a); const w = 15 * Math.max(.6, k); rrect(c, -w, -2, w * 2, 8, 4, '#a0522055'); rrect(c, -w, -5, w * 2, 8, 4, i % 3 ? '#fff0a8' : '#ffe27a'); c.restore(); }); c.globalAlpha = 1;
    (p.tops || []).forEach(t => TOPS[t.k].draw(c, t.x, t.y, 1.15 * Math.max(.75, k), t.a || 0));
    if (b > .2) { c.lineCap = 'round'; c.lineWidth = r * .022; c.strokeStyle = '#ffffff' + (b > .6 ? '66' : '33'); c.beginPath(); c.arc(x, y, r * .93, 3.5, 4.4); c.stroke(); }
  }
  const BOX = { donut: [1.2, 1.2, 1.2], cup: [1.3, 2.15, 1.2], pizza: [1.04, 1.04, 1.04] };   // half width, up, down (in r)
  const FOOD = { donut: drawDonut, cup: drawCupcake, pizza: drawPizza };
  function newFoodCv(it, part) { const b = BOX[it.kind], cv = document.createElement('canvas'); cv.width = Math.ceil(b[0] * 2 * it.r); cv.height = Math.ceil((b[1] + b[2]) * it.r); const c = cv.getContext('2d'); c.translate(b[0] * it.r - it.x, b[1] * it.r - it.y); FOOD[it.kind](c, it, part); return cv; }
  function drawFood(c, it) {   // copies the food's own little canvas; repaints it only when something changed
    const b = BOX[it.kind], dx = it.x - b[0] * it.r, dy = it.y - b[1] * it.r;
    if (it.eatCv) { c.drawImage(it.eatCv, dx, dy); if (it.kind === 'cup') { if (!it._paper) { it._paper = document.createElement('canvas'); it._paper.width = it.eatCv.width; it._paper.height = it.eatCv.height; const q = it._paper.getContext('2d'); q.translate(-dx, -dy); drawPaper(q, it); } c.drawImage(it._paper, dx, dy); } return; }
    const key = [Math.round((it.bake || 0) * 20), it.icing, Math.round((it.icingT == null ? 1 : it.icingT) * 12), (it.spr || []).length, Math.round((it.fill || 0) * 12), (it.cheese || []).length, (it.tops || []).length, it.sauceV || 0].join();
    const now = performance.now(); if (key !== it._key && !(it._t > now - 60)) { it._key = key; it._t = now; it._cv = newFoodCv(it); }   // at most ~16 repaints a second
    c.drawImage(it._cv, dx, dy);
  }
  // take a bite: a scalloped hole with a crumbly edge, at x,y in the food's own coordinates
  function bite(it, x, y, r) {
    if (!it.eatCv) it.eatCv = newFoodCv(it, 'food');
    const c = it.eatCv.getContext('2d'), a0 = rnd(0, TAU), scal = (k, f) => { for (let i = 0; i < 7; i++) { const a = a0 + i / 7 * TAU; circ(c, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .42 * k + (k - 1) * r * .5, f); } circ(c, x, y, r * .7, f); };
    c.globalCompositeOperation = 'source-atop'; scal(1.12, it.kind === 'cup' ? lit(it.batter, .25) : '#ffe9bd'); c.globalCompositeOperation = 'destination-out'; scal(1, '#000'); c.globalCompositeOperation = 'source-over';
  }

  // ---------- kitchen things ----------
  function drawBowl(c, x, y, r, back) {
    const e = y - r * .1;
    if (back) { shadow(c, x, y + r * .9, r * .95, r * .2, .6); ell(c, x, e, r, r * .32, '#ffffff'); ell(c, x, e, r * .95, r * .285, lin(c, x, e - r * .3, x, e + r * .3, '#2a68b8', '#7fb8f0')); return; }
    const im = sprite('bowl' + r, r * 2.1, r * 1.5, q => { q.translate(r * 1.05, r * .45); const ey = -r * .1;
      const body = () => { q.beginPath(); q.moveTo(-r, ey); q.bezierCurveTo(-r * .98, r * .55, -r * .6, r * .92, 0, r * .92); q.bezierCurveTo(r * .6, r * .92, r * .98, r * .55, r, ey); q.ellipse(0, ey, r, r * .32, 0, 0, Math.PI); q.closePath(); };
      ell(q, 0, r * .9, r * .42, r * .08, '#1f5597'); body(); paint(q, lin(q, -r, 0, r, 0, '#8ec8ff', '#3f8fe6', '#1d5cae')); q.save(); body(); q.clip();
      for (let j = 0; j < 4; j++) for (let i = -5; i <= 5; i++) { const xx = (i + (j % 2) * .5) * r * .27, yy = r * (.38 + j * .2) - Math.pow(xx / r, 2) * r * .22; ell(q, xx, yy, r * .055, r * .055, '#ffffffd0'); }
      ell(q, -r * .62, r * .3, r * .08, r * .32, '#ffffff66', null, 0, .35); q.fillStyle = lin(q, 0, r * .4, 0, r * .95, '#0b3a7a00', '#0b3a7a77'); q.fillRect(-r, 0, r * 2, r); q.restore();
      q.beginPath(); q.ellipse(0, ey, r * .975, r * .3, 0, 0, Math.PI); q.lineWidth = r * .055; q.strokeStyle = '#ffffff'; q.stroke(); q.beginPath(); q.ellipse(0, ey + r * .035, r * .985, r * .31, 0, 0, Math.PI); q.lineWidth = 3; q.strokeStyle = '#1d5cae88'; q.stroke(); });
    c.drawImage(im, x - r * 1.05, y - r * .45);
  }
  function drawBatter(c, b) {   // what is in the bowl; b.mixed 0..1, b.spin = angle
    const x = b.x, y = b.y - b.r * .1, r = b.r, m = b.mixed || 0, sp = b.spin || 0;
    c.save(); c.beginPath(); c.ellipse(x, y, r * .94, r * .28, 0, 0, TAU); c.clip();
    if (b.blobs.length) {
      if (m > 0) { c.globalAlpha = Math.min(1, m * 1.4); ell(c, x, y + 6, r, r * .3, lin(c, x - r, y, x + r, y, lit(b.batter, .4), b.batter, dark(b.batter, .18))); c.globalAlpha = 1; }
      if (m < 1) { c.globalAlpha = 1 - m * m; b.blobs.slice().sort((p, q) => Math.sin(p.a + sp) - Math.sin(q.a + sp)).forEach(bl => { const a = bl.a + sp, bx = x + Math.cos(a) * bl.d * r * (1 - m * .4), by = y + 8 + Math.sin(a) * bl.d * r * .26, col = mix(bl.c, b.batter, m); if (bl.yolk) { ell(c, bx, by + 6, bl.r * 1.7, bl.r * .7, '#fffef5cc'); ball(c, bx, by - 6, bl.r * .8, bl.r * .62, col); } else ball(c, bx, by, bl.r * (1.15 + m), bl.r * (.75 + m * .3), col, bl.liquid ? 1 : 0); }); c.globalAlpha = 1; }
      if (m > .1) { c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const k = .2 + i * .2; c.lineWidth = 7; c.strokeStyle = dark(b.batter, .22) + '99'; c.beginPath(); c.ellipse(x, y + 4, r * k, r * k * .3, 0, sp * 1.4 + i * 1.3, sp * 1.4 + i * 1.3 + 2.6); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#ffffff88'; c.beginPath(); c.ellipse(x, y - 1, r * k, r * k * .3, 0, sp * 1.4 + i * 1.3 + .2, sp * 1.4 + i * 1.3 + 2.2); c.stroke(); } }
    }
    (b.pieces || []).forEach(p => drawPiece(c, p.k, x + Math.cos(p.a + sp * p.sp) * p.d * r * .85, y + 4 + Math.sin(p.a + sp * p.sp) * p.d * r * .22, p.rot + sp, 1.35));
    (b.tops || []).forEach(t => TOPS[t.k].draw(c, x + t.dx * r, y + t.dy * r * .24, 1.2, t.a));
    c.restore();
  }
  function drawBoard(c, x, y, w, h) { shadow(c, x + w / 2, y + h * .56, w * .6, h * .66, .55);
    c.drawImage(sprite('board' + w + 'x' + h, w, h + 22, q => { rrect(q, 0, 20, w, h, 44, '#7d4517'); wood(q, 0, 0, w, h, 44, '#dda05c', 23); rrect(q, 26, 26, w - 52, h - 52, 28, null, '#a8662a66', 6); rrect(q, 29, 29, w - 52, h - 52, 28, null, '#ffe2b066', 3); circ(q, w - 62, h / 2, 21, '#8a5224'); circ(q, w - 62, h / 2 + 4, 17, '#5e3310');
      const R = seeded(5); for (let i = 0; i < 26; i++) blob(q, w * (.2 + R() * .6), h * (.2 + R() * .6), 10 + R() * 60, 6 + R() * 30, '#fffaf0', .22); }), x, y); }
  function drawSheet(c, x, y, w, h) { shadow(c, x + w / 2, y + h * .56, w * .6, h * .66, .55);
    c.drawImage(sprite('sheet' + w + 'x' + h, w, h + 14, q => { rrect(q, 0, 12, w, h, 30, '#56636f'); rrect(q, 0, 0, w, h, 30, lin(q, 0, 0, w, h, '#f2f6f9', '#b4c1cc', '#8392a0')); rrect(q, 18, 18, w - 36, h - 36, 18, lin(q, 0, 0, w, h, '#8d9ba8', '#a9b6c1')); rrect(q, 26, 26, w - 52, h - 52, 14, '#fff6e4'); q.strokeStyle = '#ecdcbc'; q.lineWidth = 3; for (let i = 1; i < 6; i++) { q.beginPath(); q.moveTo(26, 26 + (h - 52) * i / 6); q.lineTo(w - 26, 20 + (h - 52) * i / 6); q.stroke(); } }), x, y); }
  function drawPlate(c, x, y, r, flat) { const f = flat || .55; shadow(c, x, y + r * f * .35, r * 1.12, r * f * 1.05, .55);
    c.drawImage(sprite('plate' + r + f, r * 2 + 8, r * f * 2 + 30, q => { q.translate(r + 4, r * f + 4); ell(q, 0, 18, r * .97, r * f, '#9db4cc'); ell(q, 0, 0, r, r * f, lin(q, -r, -r * f, r, r * f, '#ffffff', '#f4f8fc', '#cfdcea')); ell(q, 0, 0, r * .93, r * f * .93, null, '#ff8fb4', r * .025); ell(q, 0, 0, r * .87, r * f * .87, null, '#5fc6bd', r * .012);
      ell(q, 0, 0, r * .74, r * f * .74, lin(q, 0, -r * f * .7, 0, r * f * .7, '#d3dfeb', '#ffffff')); }), x - r - 4, y - r * f - 4); }
  function drawDough(c, d) {
    const t = d.flat || 0, rx = d.r * (1 - t) + d.tx * t, ry = d.r * .8 * (1 - t) + d.ty * t, k = Math.max(0, 1 - t * 1.6), col = d.col;
    shadow(c, d.x, d.y + ry * (.12 + .35 * k), rx * 1.12, ry * 1.1, .55);
    c.save(); c.translate(d.x, d.y); c.scale(1, ry / rx); c.beginPath(); wavy(c, 0, 8 + 10 * k, rx, 2, .012 * t); paint(c, dark(col, .35)); c.beginPath(); wavy(c, 0, 0, rx, 2, .012 * t);
    const g = c.createRadialGradient(-rx * .35 * k, -rx * .4 * k, rx * .05, 0, 0, rx * 1.02); g.addColorStop(0, lit(col, .5)); g.addColorStop(.35 + .5 * t, lit(col, .12)); g.addColorStop(1, dark(col, .3 - .14 * t)); paint(c, g); c.restore();
    if (k > .2) ell(c, d.x - rx * .36, d.y - ry * .42, rx * .22, ry * .12, '#ffffffaa', null, 0, -.4);
    if (t > .1) { const R = seeded(44); c.save(); c.globalAlpha = t * .6; for (let i = 0; i < 16; i++) { const a = R() * TAU, q = Math.sqrt(R()) * .8; ell(c, d.x + Math.cos(a) * q * rx, d.y + Math.sin(a) * q * ry, 5 + R() * 16, 3 + R() * 6, '#fffdf6'); } c.restore(); }
    (d.cuts || []).forEach(ct => { if (ct.done) { circ(c, ct.x, ct.y, 94, null, dark(col, .4), 9); circ(c, ct.x, ct.y + 3, 92, null, '#fffaf0aa', 3); circ(c, ct.x, ct.y, 31, '#c98a4a', dark(col, .45), 6); } else { c.setLineDash([18, 14]); circ(c, ct.x, ct.y, 92, null, '#d98a34aa', 6); c.setLineDash([]); } });
  }
  function drawOven(c, o, glow) {   // the inside; the food goes over it, then drawOvenFront
    const { x, y, w, h } = o; shadow(c, x + w / 2, y + h + 8, w * .62, 46, .6);
    rrect(c, x + 34, y + 96, w - 68, h - 136, 20, lin(c, 0, y + 90, 0, y + h - 40, mix('#2b1a14', '#ff7a1a', glow * .55), mix('#4a2f24', '#ffb03a', glow * .75)));
    c.strokeStyle = mix('#7d6a60', '#ffd08a', glow); c.lineWidth = 5; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(x + 40, y + 200 + i * 110); c.lineTo(x + w - 40, y + 200 + i * 110); c.stroke(); }
    if (glow) { const n = performance.now() / 160; for (let i = 0; i < 9; i++) { const fx = x + 70 + i * (w - 140) / 8, fh = 22 + 12 * Math.sin(n + i * 1.9); blob(c, fx, y + h - 50, 24, fh + 14, '#ff8a1f', glow * .9); blob(c, fx, y + h - 46, 12, fh * .7 + 6, '#fff0a0', glow); } }
  }
  function drawOvenFront(c, o, glow, door, dial) {
    const { x, y, w, h } = o;
    c.drawImage(sprite('oven' + w + h, w + 20, h + 30, q => { q.translate(10, 4); rrect(q, 30, h - 14, 54, 34, 10, '#8a3b2c'); rrect(q, w - 84, h - 14, 54, 34, 10, '#8a3b2c');
      q.beginPath(); q.roundRect(0, 0, w, h, 44); q.roundRect(38, 100, w - 76, h - 144, 18); q.fillStyle = lin(q, 0, 0, w, h, '#ff9d84', '#ff6b52', '#cf4530'); q.fill('evenodd'); rrect(q, 34, 96, w - 68, h - 136, 22, null, '#ffe9dc', 10); rrect(q, 40, 102, w - 80, h - 148, 18, null, '#8a3b2c66', 4);
      rrect(q, 24, 18, w - 48, 60, 22, lin(q, 0, 18, 0, 78, '#fff6ec', '#ffd9c2')); ['#ffd23f', '#5fc6bd', '#7fb8f0'].forEach((k, i) => { ball(q, 70 + i * 62, 48, 20, 20, k, .5); rrect(q, 67 + i * 62, 32, 6, 16, 3, '#ffffff'); }); rrect(q, 20, 12, w * .5, 7, 4, '#ffffff77'); }), x - 10, y - 4);
    const dx = x + w - 74, dy = y + 48; circ(c, dx, dy, 25, '#ffffff', '#8a3b2c', 4); if (dial) { c.beginPath(); c.moveTo(dx, dy); c.arc(dx, dy, 20, -Math.PI / 2, -Math.PI / 2 + TAU * dial); c.closePath(); paint(c, '#ffb703'); }
    c.save(); c.translate(dx, dy); c.rotate(TAU * (dial || 0)); rrect(c, -3, -20, 6, 22, 3, '#8a3b2c'); c.restore();
    if (door > 0) { const X = x + 38, Y = y + 100, W = w - 76, H = (h - 144) * door; c.save(); c.globalAlpha = .3; rrect(c, X, Y, W, H, 16, glow ? '#ffb25a' : '#bfe6ff'); c.restore(); c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); poly(c, [[X + 40, Y], [X + 120, Y], [X + 20, Y + 300], [X - 60, Y + 300]], '#ffffff44'); poly(c, [[X + 150, Y], [X + 180, Y], [X + 80, Y + 300], [X + 50, Y + 300]], '#ffffff33'); c.restore(); rrect(c, X + 50, Y + H - 18, W - 100, 20, 10, lin(c, 0, Y + H - 18, 0, Y + H + 2, '#ffffff', '#b8c4ce')); }
    if (glow) blob(c, x + w / 2, y + h / 2 + 40, w * .72, h * .7, '#ffb03a', glow * (.28 + .06 * Math.sin(performance.now() / 180)));
  }
  function drawTool(c, kind, x, y, o = {}) {
    c.save();
    const handle = (X, Y, W, H, col) => rrect(c, X, Y, W, H, Math.min(W, H) / 2, W > H ? lin(c, 0, Y, 0, Y + H, lit(col, .45), col, dark(col, .4)) : lin(c, X, 0, X + W, 0, lit(col, .45), col, dark(col, .4)));
    if (kind === 'spoon') { c.translate(x, y); c.rotate(.42); handle(-11, -270, 22, 250, '#cf8f50'); ell(c, 0, 0, 40, 54, lin(c, -40, 0, 40, 0, '#f0bd80', '#cf8f50', '#965a26')); ell(c, 2, 4, 28, 40, lin(c, -28, 0, 28, 0, '#a86a32', '#dba262')); if (o.col) ell(c, 0, 22, 36, 30, o.col); }
    else if (kind === 'pin') { shadow(c, x, y + 44, 250, 34, .5); handle(x - 285, y - 17, 110, 34, '#e8564a'); handle(x + 175, y - 17, 110, 34, '#e8564a'); rrect(c, x - 200, y - 42, 400, 84, 26, lin(c, 0, y - 42, 0, y + 42, '#ffe0b0', '#dfa263', '#9a5d28'));
      c.save(); c.beginPath(); c.roundRect(x - 200, y - 42, 400, 84, 26); c.clip(); c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const u = (((y * 1.1 + i * 34) % 170) + 170) % 170, yy = y - 42 * Math.cos(u / 170 * Math.PI); c.strokeStyle = '#8a4f1e55'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 160 + i * 34, yy); c.lineTo(x - 20 + i * 40, yy); c.stroke(); } rrect(c, x - 180, y - 32, 360, 9, 5, '#ffffff88'); c.restore(); }
    else if (kind === 'knife') { c.translate(x, y + (o.chop || 0)); c.rotate(-.1); c.beginPath(); c.moveTo(-14, 6); c.lineTo(178, 6); c.quadraticCurveTo(186, -50, 110, -78); c.lineTo(-14, -78); c.closePath(); paint(c, lin(c, 0, -78, 0, 6, '#c4d0da', '#eef4f8', '#ffffff'), '#8a99a6', 3); poly(c, [[20, -70], [50, -70], [30, 0], [0, 0]], '#ffffffaa'); handle(-138, -76, 132, 46, '#e8564a'); [-110, -72, -34].forEach(X => circ(c, X, -53, 5, '#ffe9dc')); }
    else if (kind === 'ladle') { const col = o.col || '#d92e20'; shadow(c, x + 10, y + 36, 62, 26, .4); c.translate(x, y); c.save(); c.rotate(.5); handle(-9, -240, 18, 200, '#a9b8c4'); c.restore(); circ(c, 0, 0, 52, rad(c, 0, 0, 52, '#ffffff', '#c9d5df', '#7c8b98')); circ(c, 0, 0, 40, rad(c, 0, 0, 40, lit(col, .45), col, dark(col, .25))); ell(c, -12, -14, 11, 6, '#ffffff99', null, 0, -.5); }
    else if (kind === 'shaker') { const col = o.col || '#ff8ec7'; c.translate(x, y - 50); c.rotate(Math.PI + Math.sin(performance.now() / 70) * .22); rrect(c, -46, -20, 92, 130, 26, lin(c, -46, 0, 46, 0, '#ffffff', '#e3f1fb', '#a9c6dc')); rrect(c, -39, 10, 78, 92, 20, lin(c, -39, 0, 39, 0, lit(col, .4), col, dark(col, .25))); c.beginPath(); c.roundRect(-50, -52, 100, 40, 16); paint(c, lin(c, -50, 0, 50, 0, '#ffffff', '#c3d0db', '#7c8b98')); [-24, 0, 24].forEach(X => circ(c, X, -44, 5, '#44515c')); rrect(c, -34, -6, 9, 100, 5, '#ffffffaa'); }
    else if (kind === 'fork') { c.translate(x, y); c.rotate(.5); handle(-9, -250, 18, 190, '#b4c2cd'); rrect(c, -30, -80, 60, 34, 16, lin(c, -30, 0, 30, 0, '#ffffff', '#b4c2cd', '#83929f')); [-25, -8, 9].forEach(X => rrect(c, X, -62, 11, 62, 5, lin(c, X, 0, X + 11, 0, '#ffffff', '#9fafbb'))); }
    c.restore();
  }

  // ---------- the kitchen (painted once) ----------
  function jar(c, x, y, w, h, fill, lid) { shadow(c, x + w / 2, y, w * .6, 9, .5); rrect(c, x, y - h, w, h, 14, '#eaf7ffcc'); rrect(c, x + 5, y - h * .74, w - 10, h * .74 - 5, 10, lin(c, x, 0, x + w, 0, lit(fill, .3), fill, dark(fill, .3))); rrect(c, x - 2, y - h - 10, w + 4, 20, 7, lin(c, 0, y - h - 10, 0, y - h + 10, lit(lid, .3), dark(lid, .15))); rrect(c, x + 9, y - h + 18, 8, h - 36, 4, '#ffffffaa'); }
  function plant(c, x, y, s) { at(c, x, y, s, c => { for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * .27; ell(c, Math.cos(a) * 44, -62 + Math.sin(a) * 40, 30, 11, i % 2 ? '#3fa845' : '#6fd05c', null, 0, a); } poly(c, [[-34, -46], [34, -46], [26, 0], [-26, 0]], lin(c, -34, 0, 34, 0, '#ff9b75', '#d9593a')); rrect(c, -39, -56, 78, 16, 6, lin(c, -39, 0, 39, 0, '#ffb191', '#e06a48')); }); }
  function windowBox(c, x, y, w, h) {
    rrect(c, x - 18, y - 18, w + 36, h + 36, 16, '#ffffff'); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = lin(c, 0, y, 0, y + h, '#5fc0ff', '#d6f3ff'); c.fillRect(x, y, w, h);
    blob(c, x + w * .74, y + h * .3, h * .5, h * .5, '#fff2a0', .9); circ(c, x + w * .74, y + h * .3, h * .12, '#ffe14d');
    [[.2, .28, 1], [.48, .18, .7]].forEach(p => [[-26, 6, 22], [0, -4, 30], [28, 6, 22]].forEach(q => circ(c, x + w * p[0] + q[0] * p[2], y + h * p[1] + q[1] * p[2], q[2] * p[2], '#ffffffee')));
    ell(c, x + w * .2, y + h * 1.02, w * .55, h * .36, '#8fdc6a'); ell(c, x + w * .85, y + h * 1.05, w * .5, h * .32, '#62c04c'); rrect(c, x + w * .24 - 6, y + h * .6, 12, h * .2, 3, '#8a5a2a'); circ(c, x + w * .24, y + h * .54, h * .12, '#3fa845'); c.restore();
    rrect(c, x + w / 2 - 7, y, 14, h, 0, '#ffffff'); rrect(c, x, y + h * .52, w, 12, 0, '#ffffff');
    [0, 1].forEach(s => { c.save(); c.translate(s ? x + w + 26 : x - 26, y - 30); c.scale(s ? -1 : 1, 1); c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .32, 0); c.bezierCurveTo(w * .28, h * .5, w * .16, h * .75, w * .03, h * .95); c.lineTo(0, h * .95); c.closePath(); paint(c, lin(c, 0, 0, w * .3, 0, '#ff6d6d', '#ff9b9b', '#ff6d6d', '#ffabab', '#f05757')); c.restore(); });
    rrect(c, x - 40, y - 44, w + 80, 16, 8, '#b8713a'); rrect(c, x - 34, y + h + 14, w + 68, 22, 8, lin(c, 0, y + h + 14, 0, y + h + 36, '#ffffff', '#cbdad8'));
  }
  function shelf(c, x, y, w, n) { const J = [[56, 96, '#ffcf5c', '#e8564a'], [66, 76, '#ff7a90', '#ffd23f'], [50, 108, '#c98a4a', '#3f8fe6'], [62, 84, '#8fd46a', '#ff9f3c'], [56, 100, '#fff3dc', '#5fc6bd'], [64, 72, '#b98aff', '#e8564a']];
    let X = x + 24; for (let i = 0; i < n; i++) { const j = J[i % 6]; jar(c, X, y, j[0], j[1], j[2], j[3]); X += j[0] + 16; }
    wood(c, x, y, w, 24, 8, '#c98a4e', 3); c.fillStyle = '#4a200833'; c.fillRect(x + 8, y + 24, w - 16, 10); [x + 40, x + w - 56].forEach(q => rrect(c, q, y + 22, 16, 30, 6, '#8a5224')); }
  function rail(c, x, y, w) { rrect(c, x, y, w, 12, 6, lin(c, 0, y, 0, y + 12, '#ffe9a8', '#b8862a'));
    const hook = X => { c.strokeStyle = '#b8862a'; c.lineWidth = 5; c.beginPath(); c.arc(X, y + 14, 8, -1.2, 2.6); c.stroke(); }, step = w / 6; for (let i = 0; i < 6; i++) { const X = x + step * (i + .5); hook(X); c.save(); c.translate(X, y + 24);
      if (i === 0) { rrect(c, -5, 0, 10, 70, 5, '#a9b8c4'); circ(c, 0, 84, 24, '#c9d5df'); circ(c, 0, 84, 17, '#8fa0ae'); }
      if (i === 1) { rrect(c, -6, 0, 12, 60, 6, '#cf8f50'); rrect(c, -20, 52, 40, 58, 12, '#dba262'); [-9, 0, 9].forEach(q => rrect(c, q - 2, 62, 5, 38, 2, '#8a5224')); }
      if (i === 2) { rrect(c, -7, 0, 14, 44, 7, '#e8564a'); c.strokeStyle = '#c3d0db'; c.lineWidth = 4; [6, 14, 22].forEach(q => { c.beginPath(); c.ellipse(0, 78, q, 34, 0, 0, TAU); c.stroke(); }); }
      if (i === 3) { circ(c, 0, 62, 46, '#3c4854'); circ(c, 0, 62, 38, rad(c, 0, 62, 38, '#7d8d9b', '#55626e', '#36414b')); rrect(c, -6, -4, 12, 26, 5, '#e8564a'); }
      if (i === 4) { rrect(c, -30, 6, 60, 88, 10, '#7fd6cd'); rrect(c, -30, 6, 60, 18, 8, '#ffffff'); rrect(c, -30, 66, 60, 10, 0, '#ffffff'); }
      if (i === 5) { rrect(c, -5, 0, 10, 60, 5, '#cf8f50'); ell(c, 0, 82, 22, 30, '#dba262'); ell(c, 0, 84, 14, 21, '#a86a32'); }
      c.restore(); } }
  function cloth(c, y, h) {
    c.save(); c.beginPath(); c.moveTo(0, 1080); c.lineTo(0, y); for (let i = 0; i < 32; i++) c.quadraticCurveTo(i * 60 + 30, y - 26, i * 60 + 60, y); c.lineTo(1920, 1080); c.closePath(); c.fillStyle = '#4a200844'; c.save(); c.translate(0, -8); c.fill(); c.restore(); c.fillStyle = '#fffaf2'; c.fill(); c.clip();
    c.fillStyle = '#ff5a5a55'; for (let i = 0; i < 24; i++) c.fillRect(i * 80, y - 30, 40, h + 40); for (let j = 0; j < 5; j++) c.fillRect(0, y - 20 + j * 80, 1920, 40); c.fillStyle = lin(c, 0, y, 0, y + h, '#ffffff00', '#a03c2033'); c.fillRect(0, y - 30, 1920, h + 60); c.restore(); }
  function kitchen(c, menu) {
    const H = menu ? 770 : 336; c.clearRect(0, 0, 1920, 1080);
    c.fillStyle = lin(c, 0, 0, 0, H, '#7fcfc8', '#bfeae2'); c.fillRect(0, 0, 1920, H);
    for (let j = 0; j * 56 < H; j++) for (let i = -1; i < 14; i++) { const x = i * 144 + (j % 2) * 72, k = ((i * 7 + j * 13) % 5) / 5; rrect(c, x + 3, j * 56 + 3, 138, 50, 8, '#ffffff' + (k > .6 ? '44' : k > .3 ? '30' : '22')); rrect(c, x + 10, j * 56 + 8, 90, 5, 3, '#ffffff40'); }
    if (menu) {
      windowBox(c, 1360, 178, 420, 420); shelf(c, 60, 270, 470, 5); shelf(c, 60, 560, 470, 6); rail(c, 640, 330, 560);
      const flags = ['#ff6d6d', '#ffd23f', '#5fb2ff', '#7fd65c', '#ff9ec4', '#b98aff']; c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 124); c.quadraticCurveTo(960, 214, 1920, 124); c.stroke();
      for (let i = 0; i < 26; i++) { const t = (i + .5) / 26, x = t * 1920, y = 124 + 90 * 2 * t * (1 - t); poly(c, [[x - 26, y], [x + 26, y], [x, y + 46]], flags[i % 6]); }
    } else { shelf(c, 40, 296, 400, 5); rail(c, 486, 172, 690); windowBox(c, 1270, 60, 380, 206); plant(c, 1790, 336, 1.5); }
    // worktop: boards that get wider towards us
    const B = menu ? [H, 812, 870, 950, 1080] : [H, 388, 456, 540, 646, 790, 1080]; for (let i = 0; i < B.length - 1; i++) wood(c, -10, B[i], 1940, B[i + 1] - B[i] - 3, 0, i % 2 ? '#e6ad6c' : '#dfa160', 11 + i * 5);
    c.fillStyle = '#ffffff66'; c.fillRect(0, H, 1920, 6); c.fillStyle = lin(c, 0, H, 0, H + 60, '#4a200844', '#4a200800'); c.fillRect(0, H + 6, 1920, 60);
    if (menu) { cloth(c, 1010, 70);
      const y = 985; plant(c, 90, y + 10, 1.35); ING.farinha.draw(c, 240, y - 78, 1.45); ING.ovo.draw(c, 372, y - 38, 1.15); jar(c, 1520, y + 6, 84, 128, '#ff7a90', '#ffd23f'); ING.leite.draw(c, 1668, y - 66, 1.3); shadow(c, 1800, y, 90, 16); drawVeg(c, 'tomate', 1775, y - 44, .95); drawVeg(c, 'tomate', 1866, y - 30, .7); }
    else { poly(c, [[1290, H], [1640, H], [1180, 830], [560, 830]], '#ffffff1c'); const R = seeded(77); for (let i = 0; i < 40; i++) blob(c, 960 + (R() - .5) * 1100, 610 + (R() - .5) * 300, 20 + R() * 90, 10 + R() * 34, '#fffaf0', .13); cloth(c, 838, 242); }
  }

  // ---------- menu cards: the finished dish on a plate ----------
  const CARD = { donut: ['#ffc2dc', '#ff7db0'], pizza: ['#ffe39a', '#ffad3d'], salad: ['#d4f7a8', '#79cf55'], cupcake: ['#dccbff', '#9d7bf0'] };
  function preview(k, c, W, H) {
    const [a, b] = CARD[k], X = W / 2, Y = 215; c.clearRect(0, 0, W, H); c.fillStyle = lin(c, 0, 0, 0, H, a, b); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i += 2) { const p = i / 16 * TAU, q = (i + 1) / 16 * TAU; poly(c, [[X, Y], [X + Math.cos(p) * 600, Y + Math.sin(p) * 600], [X + Math.cos(q) * 600, Y + Math.sin(q) * 600]], '#ffffff2e'); }
    blob(c, X, Y, 230, 230, '#ffffff', .75);
    if (k === 'donut' || k === 'pizza') drawPlate(c, X, Y, 172, .96); else drawPlate(c, X, Y + 118, 172, .34);
    if (k === 'donut') { const it = { kind: 'donut', x: X, y: Y, r: 132, bake: 1, icing: ICING.rosa[0], spr: [] }; for (let i = 0; i < 46; i++) { const t = i * 2.4, r = 58 + (i * 37 % 46); it.spr.push({ x: X + Math.cos(t) * r, y: Y + Math.sin(t) * r, a: i, c: SPR.arco.cols[i % 6] }); } drawFood(c, it); }
    if (k === 'pizza') { const p = { kind: 'pizza', x: X, y: Y, r: 148, bake: .8, cheese: [], tops: [] }; p.sauceCv = document.createElement('canvas'); p.sauceCv.width = p.sauceCv.height = 400; fillSauce(p.sauceCv.getContext('2d'));
      for (let i = 0; i < 110; i++) { const t = i * 2.4, r = Math.sqrt(i / 110) * 122; p.cheese.push({ x: X + Math.cos(t) * r, y: Y + Math.sin(t) * r, a: i }); }
      [['tomate', -62, -58], ['cogumelo', 48, -72], ['azeitona', 4, -8], ['pimento', -54, 52], ['tomate', 66, 50], ['azeitona', 88, -14], ['cogumelo', 6, 86], ['azeitona', -98, 4]].forEach(([t, x, y]) => p.tops.push({ k: t, x: X + x, y: Y + y, a: x })); drawFood(c, p); }
    if (k === 'salad') { const bw = { x: X, y: Y + 12, r: 150, blobs: [], pieces: [], tops: [] }; drawBowl(c, bw.x, bw.y, 150, true); for (let i = 0; i < 26; i++) drawPiece(c, ['alface', 'tomate', 'alface', 'pepino', 'cenoura'][i % 5], X + Math.sin(i * 2.1) * 112, Y - 14 - (i % 7) * 9 * (1 - Math.abs(Math.sin(i * 2.1)) * .7), i, 1.25); [[-40, -46], [30, -60], [70, -26]].forEach((p, i) => TOPS[['ovo', 'queijo', 'milho'][i]].draw(c, X + p[0], Y + p[1], 1.2)); drawBowl(c, bw.x, bw.y, 150, false); }
    if (k === 'cupcake') { const it = { kind: 'cup', x: X, y: Y + 30, r: 104, paper: '#5fc0ff', batter: '#c48a5a', fill: 1, bake: 1, icing: ICING.rosa[0], spr: [] }; for (let i = 0; i < 26; i++) { const t = (i % 9) / 9; it.spr.push({ x: X + Math.sin(i * 2.7) * 96 * (.3 + .6 * t), y: it.y - 140 + t * 100, a: i, c: SPR.arco.cols[i % 6] }); } drawFood(c, it); }
    [[52, 70, 14], [W - 46, 120, 18], [66, 330, 12], [W - 64, 330, 14]].forEach(s => star(c, s[0], s[1], s[2], '#ffffffcc'));
  }
  // tomato sauce, 400x400
  function sauceDab(c, x, y) { circ(c, x, y, 46, '#cf2a1c'); circ(c, x - 3, y - 4, 38, '#e23b29'); ell(c, x - 12, y - 14, 12, 6, '#ff7a5e99', null, 0, -.5); }
  function fillSauce(c) { const R = seeded(8); circ(c, 200, 200, 172, rad(c, 200, 200, 172, '#f2543c', '#dc3222', '#b92114')); for (let i = 0; i < 70; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 156; ell(c, 200 + Math.cos(a) * r, 200 + Math.sin(a) * r, 3 + R() * 10, 2 + R() * 5, i % 5 ? '#ff866866' : '#3f8a2c88', null, 0, a); } }

  window.CozArt = { TAU, rnd, mix, lit, dark, circ, ell, rrect, star, ball, blob, soft, shadow, ING, VEG, TOPS, ICING, SPR, DOUGH, drawVeg, drawPiece, sprinkle, drawFood, bite, drawBowl, drawBatter, drawBoard, drawSheet, drawPlate, drawDough, drawOven, drawOvenFront, drawTool, kitchen, preview, sauceDab, fillSauce };
})();
