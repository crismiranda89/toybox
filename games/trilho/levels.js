// Turma do Trilho: worlds and levels. A level is a string of pieces, read left to right (see PIECES in build()).
//  f flat  - short flat  u step up  d step down  g gap  G wide gap with a raft  i two floating islands
//  B button that grows a bridge  m bouncy mushroom  M ...with something to find up there  p high platforms
//  A ...with something to find  a something to find on the ground  w lift of wind  W ...with something to find
//  r boulder  n snail  1 wings  2 magnet  3 giant  4 rainbow shoes
// kind: friends = find the babies, bloom = wake the flowers, feed = pick fruit for the hungry giant.
// The 4th level of each world is the harder one; it opens when the other three are done.
(() => {
  const L = (kind, track, hard) => ({ kind, track, hard: !!hard });
  const WORLDS = [
    { id: 'meadow', pt: 'Prado', en: 'Meadow', levels: [
      L('friends', '-fafgf1aufdfaf'), L('bloom', '-fagfma2fufAdfgfa'), L('feed', '-farf3arfBfMfgfa'),
      L('friends', '-fgaguuAgddGfMgnfiAfBfWf', 1)] },
    { id: 'beach', pt: 'Praia', en: 'Beach', levels: [
      L('friends', '-faGfaf4fgfafAf'), L('feed', '-fagifMf2fGfanfa'), L('bloom', '-fuafdGaf1ifWfBfaf'),
      L('feed', '-fGaiGMfnguAdGiWfgaBf', 1)] },
    { id: 'forest', pt: 'Bosque dos Pirilampos', en: 'Firefly Wood', levels: [
      L('bloom', '-famfaf3frafpaf'), L('friends', '-fuaufAddfgfWfnaf'), L('feed', '-fBaf2fmfAfgfagrfaf'),
      L('bloom', '-fuguAgdGdaBnMfiWfgraf', 1)] },
    { id: 'snow', pt: 'Montanha de Neve', en: 'Snow Mountain', levels: [
      L('friends', '-fafuafdf4fagfaf'), L('feed', '-fuuafddgfMfGfaf1fa'), L('bloom', '-faBfafWf3frfAfgfa'),
      L('friends', '-fuuMgddGaiAgBnfWfGaf', 1)] },
    { id: 'sky', pt: 'Reino das Nuvens', en: 'Cloud Kingdom', levels: [
      L('bloom', '-faifaf1fWfgfa'), L('friends', '-fwfaGfAf2fMfiaf'), L('feed', '-fWfBfaifMf4fGfaf'),
      L('feed', '-fiWGiMguAdGBaigWfnaf', 1)] },
  ];
  const BASE = 840;

  function build(w, l) {
    const def = WORLDS[w].levels[l], hard = def.hard;
    const o = { w, l, def, hard, kind: def.kind, world: WORLDS[w].id, solids: [], plats: [], stars: [], items: [], powers: [], springs: [], rocks: [], buttons: [], winds: [], snails: [] };
    let x = 0, y = BASE;
    const ground = n => { const s = o.solids[o.solids.length - 1]; if (s && s.y === y && s.x + s.w === x) s.w += n; else o.solids.push({ x, y, w: n }); x += n; };
    const star = (dx, dy) => o.stars.push({ x: x + dx, y: y - dy });
    const item = (dx, dy, via) => o.items.push({ x: x + dx, y: y - dy, via: via === undefined ? null : x + via, n: o.items.length });
    const plat = (dx, dy, n, extra) => o.plats.push(Object.assign({ x: x + dx, y: y - dy, w: n, x0: x + dx, dx: 0 }, extra));
    const PIECES = {
      'f': () => { for (let i = 0; i < 4; i++) star(110 + i * 85, 70 + Math.sin(i / 3 * Math.PI) * 90); ground(480); },
      '-': () => ground(620),
      'u': () => { y -= 110; star(170, 70); star(250, 70); ground(360); },
      'd': () => { y += 110; star(170, 70); star(250, 70); ground(360); },
      'g': () => { const n = hard ? 250 : 200; for (let i = 0; i < 3; i++) star(n * i / 2, 190 + (i === 1 ? 50 : 0)); x += n; ground(140); },
      'G': () => { plat(20, 0, 240, { raft: 1, span: 300, sp: hard ? 1.1 : .75 }); star(180, 190); star(280, 190); star(380, 190); x += 560; ground(160); },
      'i': () => { plat(170, 0, 230, { isle: 1 }); plat(570, 70, 230, { isle: 1 }); star(285, 90); star(485, 230); star(685, 160); x += 970; ground(160); },
      'B': () => { plat(480, 0, 0, { bridge: 1, full: 640 }); o.buttons.push({ x: x + 250, y, p: o.plats[o.plats.length - 1], on: false }); ground(480); for (let i = 0; i < 5; i++) star(100 + i * 110, 90); x += 640; ground(160); },
      'm': () => { o.springs.push({ x: x + 150, y }); plat(250, 430, 330, { isle: 1 }); star(330, 500); star(415, 500); star(500, 500); ground(700); },
      'M': () => { o.springs.push({ x: x + 150, y }); plat(250, 430, 330, { isle: 1 }); star(330, 500); star(500, 500); item(415, 430, 150); ground(700); },
      'p': () => { plat(80, 170, 240, { isle: 1 }); plat(380, 330, 280, { isle: 1 }); star(200, 240); star(450, 400); star(520, 400); star(590, 400); ground(780); },
      'A': () => { plat(80, 170, 240, { isle: 1 }); plat(380, 330, 280, { isle: 1 }); star(200, 240); star(440, 400); star(600, 400); item(520, 330, 200); ground(780); },
      'a': () => { item(220, 0); ground(440); },
      'w': () => { o.winds.push({ x: x + 230, y, h: 560 }); for (let i = 0; i < 4; i++) star(230, 180 + i * 110); ground(460); },
      'W': () => { o.winds.push({ x: x + 230, y, h: 560 }); star(230, 200); star(230, 320); item(230, 480); ground(460); },
      'r': () => { o.rocks.push({ x: x + 200, y, w: 130, h: 110 }); ground(480); },
      'n': () => { o.snails.push({ x: x + 240, y, x0: x + 240, t: x % 7 }); ground(480); },
    };
    for (const ch of def.track) {
      if (PIECES[ch]) PIECES[ch]();
      else { o.powers.push({ x: x + 200, y: y - 80, k: +ch }); ground(400); }
    }
    o.goal = { x: x + 640, y }; ground(1500); o.width = x - 400;
    return o;
  }
  window.TrilhoLevels = { WORLDS, build, BASE };
})();
