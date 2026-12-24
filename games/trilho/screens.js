// Turma do Trilho: title, heroes, worlds, trails, result. Everything to choose is a big card for the pointer, arrows or a gamepad.
(() => {
  const T = Toybox, A = TrilhoArt, X = TrilhoSound, G = TrilhoGame, W = TrilhoLevels.WORLDS, H = TrilhoSim.HEROES, KEYS = Object.keys(H);
  const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), num = Q.has('auto');
  const STAR = '<svg viewBox="0 0 80 80" class="CLS"><path d="M40 6 L50 29 L75 31 L56 47 L62 72 L40 58 L18 72 L24 47 L5 31 L30 29 Z" fill="#ffd23f" stroke="#e08a00" stroke-width="5" stroke-linejoin="round"/></svg>';
  const stars = n => [1, 2, 3].map(i => STAR.replace('CLS', i <= n ? 'yes' : 'no')).join('');
  let save = {}; try { save = JSON.parse(localStorage.getItem('trilho.v1')) || {}; } catch (e) { }
  const keep = () => { try { localStorage.setItem('trilho.v1', JSON.stringify(save)); } catch (e) { } };
  const got = (w, l) => save[W[w].id + (l + 1)] || 0, open = (w, l) => !W[w].levels[l].hard || [0, 1, 2].every(i => got(w, i));
  let scr = '', players = 1, team = [], w = 0, l = 0, demo = 0;

  const tx = o => T.t(o);
  function card(box, html, choose, cls) { const d = document.createElement('div'); d.className = 'card ' + (cls || ''); d.dataset.dwell = 1200; d.innerHTML = html; d.addEventListener('choose', choose); box.appendChild(d); return d; }
  function pic(d, w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; d.insertBefore(c, d.firstChild); const g = c.getContext('2d'); fn(g, 0); return { g, w, h, fn, d }; }
  let live = [];                                              // pictures that move while their card is on screen
  const shown = { title() {
    [1, 2].forEach(n => live.push(pic(card(box('title'), '<b>' + tx(n === 1 ? { pt: '1 jogador', en: '1 player' } : { pt: '2 jogadores', en: '2 players' }) + '</b>', () => { players = n; team = []; go('heroes'); }), 470, 270, (g, t) => {
      (n === 1 ? ['fox'] : ['bunny', 'bear']).forEach((k, i) => A.hero(g, k, n === 1 ? 235 : 145 + i * 180, 256, { t: t + i, s: 1.22, dance: 0, seed: i * .4 })); })));
    X.play('meadow'); return ['title'];
  }, heroes() {
    KEYS.forEach(k => { const taken = team.includes(k), d = card(box('heroes'), '<b>' + tx(H[k]) + '</b>', () => {
      if (taken || d.dataset.gone) return; team.push(k); if (team.length < players) { X.say(k, 200, 'who2'); go('heroes', true); } else { X.say(k); go('worlds', true); } }, taken ? 'taken' : '');
      live.push(pic(d, 410, 430, (g, t) => { A.el(g, 205, 408, 116, 18, 'rgba(60,80,110,.18)'); A.hero(g, k, 212, 408, { t: t + KEYS.indexOf(k) * .7, s: 1.95, dance: T.hovered && T.hovered === d ? 1 : 0, seed: KEYS.indexOf(k) * .23 }); })); });
    $('who').textContent = team.length ? tx({ pt: 'Jogador 2: quem queres ser?', en: 'Player 2: who do you want to be?' }) : tx({ pt: 'Quem queres ser?', en: 'Who do you want to be?' });
    $('hint').textContent = players > 1 ? tx({ pt: 'Jogador 1: comando da TV ou setas.  Jogador 2: comando de jogos ou teclas A, D e W.', en: 'Player 1: TV remote or arrows.  Player 2: gamepad or keys A, D and W.' }) : '';
    return ['who'];
  }, worlds() {
    W.forEach((q, i) => { const n = q.levels.reduce((s, _, j) => s + got(i, j), 0), d = card(box('worlds'), '<b>' + tx(q) + '</b><div class="num">' + n + ' / 12</div>', () => { w = i; X.say(0); go('levels'); });
      pic(d, 336, 380, g => { g.save(); g.scale(.42, .42); g.translate(-500, -140); A.drawBack(g, q.id, 300, 0); A.water(g, q.id, 300, 0, 1); A.solid(g, q.id, { x: 460, y: 800, w: 1000, h: 400 }, 460, 1400); g.restore(); A.hero(g, team[0] || 'fox', 168, 278, { t: i, s: .95, seed: .3 }); }); });
    return ['where'];
  }, levels() {
    const q = W[w]; $('wname').textContent = tx(q); X.play(q.id);
    q.levels.forEach((v, i) => { const ok = open(w, i), d = card(box('levels'), '<div class="stars">' + stars(got(w, i)) + '</div><b>' + (i + 1) + '</b>', () => { if (!open(w, i)) { X.say('locked'); return; } l = i; play(); }, ok ? '' : 'locked');
      pic(d, 400, 320, g => { g.fillStyle = A.THEMES[q.id].sky[1]; g.fillRect(0, 0, 400, 320); g.save(); g.translate(200, 306); g.scale(.6, .6); A.goal(g, v.kind, 0, 0, 0, 1); g.restore(); [0, 1, 2].forEach(j => A.icon(g, v.kind, j + i, 70 + j * 130, 268, 1));
        if (!ok) { A.rr(g, 150, 150, 100, 84, 18, '#ffb703'); g.strokeStyle = '#ffb703'; g.lineWidth = 16; g.beginPath(); g.arc(200, 150, 32, Math.PI, 0); g.stroke(); A.el(g, 200, 188, 12, 12, '#7a4a00'); } }); });
    return [];
  } };
  const btns = document.querySelector('#result .row').innerHTML; let keyed = false;
  addEventListener('keydown', () => { keyed = true; }, true); addEventListener('pointermove', () => { keyed = false; });
  const on = (id, fn) => $(id).addEventListener('choose', fn);
  const first = () => { if (keyed) setTimeout(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true })), 30); };   // with keys or a gamepad, the first card is chosen already
  const box = id => document.querySelector('#' + id + ' .row');
  function go(id, quiet) {
    scr = id; live = []; document.querySelectorAll('.scr .row').forEach(r => { r.innerHTML = ''; }); document.body.classList.toggle('play', id === 'play');
    document.querySelectorAll('.scr').forEach(s => s.classList.toggle('hidden', s.id !== id)); $('back').classList.toggle('hidden', id === 'title');
    if (id === 'play') return; if (shown[id]) { const v = shown[id](); if (!quiet && v.length) X.say(...v); }
    if (id === 'result') { G.mode = 'done'; box(id).innerHTML = btns; on('again', play); on('map', () => go('levels')); on('next', () => { [w, l] = following(); play(); }); }
    else if (!G.S || G.mode !== 'demo') attract();
    first();
  }
  function attract() { const i = demo++ % W.length; G.start(i, 0, [KEYS[i % 4], KEYS[(i + 1) % 4]], 'demo'); G.onEnd = attract; }
  function play() {
    X.say(W[w].levels[l].kind); X.play(W[w].id); go('play'); document.activeElement && document.activeElement.blur && document.activeElement.blur();
    G.start(w, l, team.length ? team : ['fox'], 'play', { auto: num, lazy: Q.has('lazy'), speed: +Q.get('speed') || 1 }); G.onEnd = ended;
  }
  function ended(S) {
    const all = S.L.items.length, n = S.got >= all ? 3 : S.got * 2 >= all ? 2 : 1, was = open(w, 3), key = W[w].id + (l + 1);
    save[key] = Math.max(save[key] || 0, n); keep(); go('result');
    $('rtext').textContent = X.line('win' + n); $('rstars').innerHTML = stars(n); $('rstars').querySelectorAll('.yes').forEach((s, i) => { s.style.animationDelay = i * .35 + 's'; setTimeout(() => X.sfx.pop(), i * 350 + 150); });
    X.say('win' + n, ...(!was && open(w, 3) ? [300, 'opened'] : []));
  }
  function following() { for (let i = l + 1; i < 4; i++) if (open(w, i)) return [w, i]; return [(w + 1) % W.length, 0]; }
  function back() { ({ title: () => { location.href = '../../index.html'; }, heroes: () => { if (team.length) { team = []; go('heroes'); } else go('title'); }, worlds: () => { team = []; go('heroes'); }, levels: () => go('worlds'), play: () => { X.hush(); go('levels'); }, result: () => go('levels') })[scr](); }
  $('back').addEventListener('choose', back); document.addEventListener('back', back);
  $('home').addEventListener('choose', () => { location.href = '../../index.html'; });
  const mus = () => $('music').classList.toggle('off', !X.on); $('music').addEventListener('choose', () => { X.toggle(); mus(); }); mus();
  const texts = () => document.querySelectorAll('[data-l]').forEach(e => { const [pt, en] = e.dataset.l.split('|'); e.textContent = tx({ pt, en }); });
  document.addEventListener('langchange', () => { texts(); if (scr !== 'play' && scr !== 'result') go(scr); });
  let f = 0; (function anim(t) { requestAnimationFrame(anim); if (++f % 3 || scr === 'play' || document.hidden) return; live.forEach(p => { p.g.clearRect(0, 0, p.w, p.h); p.fn(p.g, t / 1000); }); })(0);
  X.ready.then(() => {
    texts(); const v = (Q.get('level') || '').match(/^(\d)-(\d)$/); if (v) { w = v[1] - 1; l = v[2] - 1; }
    if (Q.has('h')) { team = Q.get('h').split(',').filter(k => H[k]); players = team.length; }
    if (v) play(); else go('title');
  });
  window.__trilho = { get scr() { return scr; }, get save() { return save; } };
})();
