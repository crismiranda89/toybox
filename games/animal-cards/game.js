// Animal Cards (Wonder Lab): pick an animal with the magic wand (hover = choose), a big card opens,
// shows + reads its name and fun fact (pt/en). "Write it!" opens Letter Paint for that animal.
//
// Dwell gating: remote.js chooses any [data-dwell] under the pointer unless it has [data-no-dwell].
// We gate tiles with reasons (see gate()): 'modal' = behind an open layer, 'closed' = in a hidden layer,
// 'unarmed' = layer just opened, 'sleep' = the tile appeared under a resting wand and waits until the
// wand leaves it. Behind-the-layer tiles also lose data-dwell so the D-pad can't reach them.
(function () {
  const T = window.Toybox, A = window.ANIMALS || [];
  const $ = id => document.getElementById(id);
  const SHOW = 9, ARM_MS = 1200;   // 9 animals + 'more' = one tidy 5 x 2 grid
  const L = {
    title: { pt: 'Cartas dos Animais', en: 'Animal Cards' },
    more: { pt: 'Mais animais', en: 'More animals' },
    hear: { pt: 'Ouvir outra vez', en: 'Hear again' },
    write: { pt: 'Escrever', en: 'Write it' },
    close: { pt: 'Fechar', en: 'Close' },
    yay: { pt: 'Boa!', en: 'Yay!' },
    hello: { pt: 'Escolhe um animal com a varinha mágica!', en: 'Pick an animal with the magic wand!' },
    allDone: { pt: 'Encontraste todos os animais!', en: 'You found all the animals!' },
    allDoneSay: { pt: 'Encontraste todos os animais! Muito bem!', en: 'You found all the animals! Well done!' },
  };
  const STAR = '<svg viewBox="0 0 40 40"><path d="M20 2 L25 14 L38 15 L28 24 L31 37 L20 30 L9 37 L12 24 L2 15 L15 14Z" fill="#ffc21a" stroke="#e08a00" stroke-width="2.5" stroke-linejoin="round"/></svg>';
  const DICE = '<svg viewBox="0 0 100 100"><rect x="8" y="8" width="84" height="84" rx="20" fill="#fff" stroke="#0002" stroke-width="4"/><g fill="#a66bff"><circle cx="30" cy="30" r="9"/><circle cx="70" cy="30" r="9"/><circle cx="50" cy="50" r="9"/><circle cx="30" cy="70" r="9"/><circle cx="70" cy="70" r="9"/></g></svg>';

  // ---------- session memory (survives the Letter Paint round trip) ----------
  const KEY = 'animalCards.seen', PARTY = 'animalCards.party';
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } },
  };
  const seen = new Set();
  try { (JSON.parse(store.get(KEY) || '[]') || []).forEach(id => { if (A.some(a => a.id === id)) seen.add(id); }); } catch (e) { }
  const saveSeen = () => store.set(KEY, JSON.stringify([...seen]));

  let shown = [];       // animal objects currently on the field
  let current = null;   // animal on the open card
  let layer = null;     // 'card' | 'trophy' | null
  let picking = false;  // an animal is hopping, its card opens in 380 ms
  let sayPending = false; // the card's name + fact are scheduled to be read
  let lastClosed = null;  // id of the animal whose card was closed last

  // ---------- dwell gates ----------
  const gates = new WeakMap();
  function gate(el, reason, on) {
    let s = gates.get(el); if (!s) gates.set(el, s = new Set());
    if (on) s.add(reason); else s.delete(reason);
    if (s.size) el.setAttribute('data-no-dwell', ''); else el.removeAttribute('data-no-dwell');
  }
  const inside = (el, x, y) => { const r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
  const sleeping = new Set();
  // A tile that appears under the resting wand "sleeps" (no dwell) until the wand leaves it, so a shaky
  // hand can't choose by accident. A 4-year-old may simply keep resting there, so a sleeping tile shows it:
  // a pulsing dashed ring at once, its icon wiggles after 1 s, and the harmless ones wake up after a beat
  // with a fresh dwell (bar from zero), so resting still works, just slowly. Tiles that leave the game
  // (Write it, Home) never wake by themselves: the wand has to move off and come back.
  const sleepTimers = new Map();
  function wakeAfter(el) {
    if (el.id === 'more') return 2500;
    // a different animal under the resting wand wakes; the one whose card was just closed doesn't (no endless loop)
    if (el.classList.contains('animal')) return el.dataset.id === lastClosed ? 0 : 3000;
    if (el.id === 'btnHear' || el.id === 'btnClose' || el.id === 'btnYay') return 2500;
    if (el === home && layer) return 2500;   // Home is the card's Close right now
    return 0;                                 // Write it, Home, flags: wait for the wand to move
  }
  function clearSleepTimers(el) { (sleepTimers.get(el) || []).forEach(clearTimeout); sleepTimers.delete(el); }
  // card speech still going (or about to start): waking Hear/Close now would cut the fact off
  const busyTalking = () => { if (sayPending) return true; try { return speechSynthesis.speaking || speechSynthesis.pending; } catch (e) { return false; } };
  function sleepTile(el) {
    gate(el, 'sleep', true); sleeping.add(el); el.classList.add('asleep');
    clearSleepTimers(el);
    const t = [setTimeout(() => { if (sleeping.has(el)) el.classList.add('nudge'); }, 1000)];
    const ms = wakeAfter(el);
    if (ms) t.push(setTimeout(function tryWake() {
      if (!sleeping.has(el) || !el.isConnected) return;
      if (layer && el !== home && !el.closest('.layer')) return;        // field tile behind an open card
      if (layer && busyTalking()) { t.push(setTimeout(tryWake, 500)); return; }
      wake(el);
      if (inside(el, T.pointer.x, T.pointer.y)) refreshDwell();
    }, ms));
    sleepTimers.set(el, t);
  }
  // any of these tiles sitting under the resting wand sleeps until the wand leaves it
  function sleepUnder(els) {
    const p = T.pointer; if (!p.active) return;
    els.forEach(el => { if (el && el.isConnected && inside(el, p.x, p.y)) sleepTile(el); });
  }
  function wake(el) { gate(el, 'sleep', false); sleeping.delete(el); clearSleepTimers(el); el.classList.remove('asleep', 'nudge'); }
  // remote.js keeps its hover start time while a tile is gated, so we restart its dwell by nudging a
  // (synthetic, untrusted) pointermove off and back on; otherwise it would fire at once.
  function refreshDwell() {
    const ev = (x, y) => new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true });
    const x = T.pointer.x, y = T.pointer.y;
    dispatchEvent(ev(-50, -50)); dispatchEvent(ev(x, y));
  }
  addEventListener('pointermove', e => {
    if (!e.isTrusted) return;   // our own refreshDwell() nudge must not wake every other sleeper
    sleeping.forEach(el => { if (!el.isConnected || !inside(el, e.clientX, e.clientY)) wake(el); });
  }, { passive: true });

  // ---------- clicks ----------
  // remote.js chooses on click straight away and ignores data-no-dwell. Two quick OK presses on an animal
  // used to open the card and then press the tile that appeared under the wand (Write it -> left the game).
  // So: no clicks while an animal is being picked, while a layer is arming, just after a layer closes or
  // a shuffle, or on any gated tile (data-no-dwell: arming, hidden, or asleep under the resting wand; a
  // third quick OK would otherwise press the sleeping 'Write it'). Moving the wand a little wakes it.
  let blockUntil = 0;
  const blockFor = ms => { blockUntil = Math.max(blockUntil, performance.now() + ms); };
  addEventListener('click', e => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const d = el && el.closest ? el.closest('[data-dwell]') : null;
    if (picking || performance.now() < blockUntil || (d && d.hasAttribute('data-no-dwell'))) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);

  // ---------- meadow: flowers, sun + clouds placed in the free gap of the top bar ----------
  (function flowers() {
    const g = $('flowers'), cols = ['#ff6fb5', '#ffe14d', '#fff', '#ff8a5c', '#b48cff'];
    let s = '';
    for (let i = 0; i < 46; i++) {
      const x = (i * 211) % 1920 + (i % 3) * 17, y = 640 + ((i * 97) % 420), r = 9 + (i % 4) * 3, c = cols[i % cols.length];
      s += `<g transform="translate(${x} ${y})"><circle r="${r}" cx="${r}" fill="${c}"/><circle r="${r}" cx="${-r}" fill="${c}"/><circle r="${r}" cy="${r}" fill="${c}"/><circle r="${r}" cy="${-r}" fill="${c}"/><circle r="${r * 0.8}" fill="#ffb300"/></g>`;
    }
    g.innerHTML = s;
  })();
  // The sun rises from behind the star counter (pinned to it, so PT and EN look the same; the
  // title can be any width). It is hidden while a layer is open (CSS), so it never goes muddy.
  // A cloud goes in the free gap of the bar only if there is room.
  function placeSky() {
    const t = $('titleText').getBoundingClientRect(), st = $('stars').getBoundingClientRect();
    const sun = $('sun'), clouds = $('clouds');
    // the meadow SVG is 'slice'-scaled to the window: map screen px to SVG units
    const k = 1920 / Math.max(innerWidth, innerHeight * 16 / 9), ox = (innerWidth * k - 1920) / 2, oy = (innerHeight * k - 1080) / 2;
    const X = x => x * k - ox, Y = y => y * k - oy;
    sun.setAttribute('transform', `translate(${X(st.left + 60)} ${Y(st.top + 6)})`);
    const gap0 = t.right + 30, gap1 = st.left - 20, w = gap1 - gap0, cx = X(gap0 + w / 2);
    clouds.innerHTML = w > 260 ? `<ellipse cx="${cx}" cy="${Y(150)}" rx="80" ry="30"/><ellipse cx="${cx + 45}" cy="${Y(130)}" rx="54" ry="34"/><ellipse cx="${cx - 50}" cy="${Y(140)}" rx="40" ry="24"/>` : '';
  }
  addEventListener('resize', placeSky);

  // ---------- animal voices: tiny synth calls, no files ----------
  // [wave, from Hz, to Hz, ms, gap ms]
  const VOICES = {
    cow: [['sawtooth', 190, 130, 700, 0]], dog: [['square', 520, 380, 140, 90], ['square', 520, 380, 140, 0]],
    cat: [['triangle', 600, 900, 220, 0], ['triangle', 900, 560, 320, 0]], lion: [['sawtooth', 140, 80, 800, 0]],
    elephant: [['sawtooth', 300, 700, 450, 0]], monkey: [['square', 700, 1100, 90, 40], ['square', 700, 1100, 90, 40], ['square', 700, 1200, 90, 0]],
    pig: [['square', 260, 200, 160, 70], ['square', 260, 200, 160, 0]], horse: [['triangle', 900, 500, 500, 0]],
    duck: [['square', 620, 520, 120, 80], ['square', 620, 520, 120, 0]], frog: [['square', 180, 240, 110, 90], ['square', 180, 240, 110, 0]],
    fish: [['sine', 400, 900, 90, 50], ['sine', 500, 1000, 90, 50], ['sine', 600, 1200, 90, 0]], rabbit: [['sine', 900, 1300, 80, 60], ['sine', 900, 1300, 80, 0]],
    bear: [['sawtooth', 120, 90, 650, 0]], giraffe: [['sine', 400, 800, 260, 60], ['sine', 800, 400, 260, 0]],
    penguin: [['square', 800, 600, 100, 60], ['square', 800, 600, 100, 60], ['square', 800, 600, 100, 0]], turtle: [['sine', 300, 260, 400, 0]],
  };
  function voice(id) {
    let t = 0;
    (VOICES[id] || [['triangle', 660, 990, 200, 0]]).forEach(([w, f0, f1, ms, gap]) => {
      setTimeout(() => {
        try {
          const ac = T._ac || (T._ac = new (window.AudioContext || window.webkitAudioContext)());
          if (ac.state === 'suspended') ac.resume();
          const o = ac.createOscillator(), g = ac.createGain(), now = ac.currentTime, d = ms / 1000;
          o.type = w; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f1, now + d);
          g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.16, now + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, now + d);
          o.connect(g).connect(ac.destination); o.start(now); o.stop(now + d + 0.02);
        } catch (e) { }
      }, t);
      t += ms + gap;
    });
    return t;
  }

  // ---------- field of animals ----------
  const field = $('field');
  const fieldTiles = () => [...field.querySelectorAll('.tile')];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function pickAnimals() {
    // Unseen animals always win (so "more" brings the remaining stickers in, and never hides the last one).
    // Among unseen, the ones not on screen come first. Among seen, mostly fresh ones, with a random mix
    // so "more" doesn't just flip between the same two sets of 8. Never the exact same set as now.
    const now = new Set(shown.map(a => a.id));
    const rank = a => seen.has(a.id) ? 10 + (now.has(a.id) ? 0.7 : 0) + Math.random() : (now.has(a.id) ? 1 : 0);
    const key = l => l.map(a => a.id).sort().join();
    let pick;
    for (let i = 0; i < 6; i++) {
      const r = new Map(A.map(a => [a.id, rank(a)]));
      pick = shuffle(A).sort((a, b) => r.get(a.id) - r.get(b.id)).slice(0, SHOW);
      if (!shown.length || key(pick) !== key(shown)) break;
    }
    return shuffle(pick);
  }
  function renderField() {
    field.innerHTML = '';
    shown.forEach((a, i) => {
      const el = document.createElement('div');
      el.className = 'tile animal' + (seen.has(a.id) ? ' seen' : '');
      el.dataset.dwell = '';
      el.dataset.id = a.id;
      el.style.animationDelay = (i * 0.05) + 's';
      el.innerHTML = `<span class="pic">${a.emoji}</span><span class="nm"></span><span class="badge">${STAR}</span>`;
      el.addEventListener('choose', () => { if (!layer && !picking) pick(el, a); });
      field.appendChild(el);
    });
    const more = document.createElement('div');
    more.className = 'tile more'; more.id = 'more'; more.dataset.dwell = '';
    more.innerHTML = `<span class="dice">${DICE}</span><span class="nm"></span>`;
    more.addEventListener('choose', () => {
      if (layer || picking) return;
      shown = pickAnimals(); renderField();
      $('more').classList.add('spin');
      T.beep(520, 80); setTimeout(() => T.beep(780, 120), 90);
      blockFor(400);
      sleepUnder(fieldTiles()); // incl. the new More tile: no instant re-shuffle from a resting wand (it wakes after 2.5 s)
    });
    field.appendChild(more);
    labels();
  }

  // ---------- language ----------
  function nameOf(a) { return a[T.lang].name; }
  function labels() {
    $('titleText').textContent = T.t(L.title);
    document.title = T.t(L.title);
    field.querySelectorAll('.animal').forEach(el => { const a = A.find(x => x.id === el.dataset.id); el.querySelector('.nm').textContent = nameOf(a); });
    const m = field.querySelector('.more .nm'); if (m) m.textContent = T.t(L.more);
    $('lblHear').textContent = T.t(L.hear);
    $('lblWrite').textContent = T.t(L.write);
    $('lblClose').textContent = T.t(L.close);
    $('lblHome').textContent = T.t(L.close);
    $('lblYay').textContent = T.t(L.yay);
    $('trophyText').textContent = T.t(L.allDone);
    $('starCount').textContent = seen.size;
    $('starTotal').textContent = '/' + A.length;
    $('starFill').style.transform = `scaleX(${(seen.size / (A.length || 1)).toFixed(3)})`;
    if (current) fillCard(current);
    placeSky();
  }
  // PT/EN: the shared pill (shared/remote.js switches the language and marks the active half)
  document.addEventListener('langchange', () => {
    labels();
    if (layer === 'card') sayCard();             // the whole card again, in the new language
    else if (layer === 'trophy') T.speak(T.t(L.allDoneSay));
  });

  // ---------- layers (modal) ----------
  const home = $('home'), overlay = $('overlay'), trophy = $('trophy');
  const LAYERS = { card: { el: overlay, tiles: [$('btnHear'), $('btnWrite'), $('btnClose')] }, trophy: { el: trophy, tiles: [$('btnYay')] } };
  Object.values(LAYERS).forEach(l => l.tiles.forEach(t => gate(t, 'closed', true)));
  let armTimer = 0, kfocus = null, lastInput = 'pointer', armedAt = 0, fieldFocus = null;
  addEventListener('pointermove', e => { if (e.isTrusted) lastInput = 'pointer'; }, { passive: true });

  function setK(el) { if (kfocus) kfocus.classList.remove('kfocus'); kfocus = el; if (el && lastInput === 'key') el.classList.add('kfocus'); }
  function openLayer(name) {
    const L0 = LAYERS[name];
    if (layer && layer !== name) { LAYERS[layer].el.hidden = true; LAYERS[layer].tiles.forEach(t => { gate(t, 'closed', true); wake(t); }); }
    layer = name;
    document.body.classList.add('modal');
    // the field goes out of reach: no dwell, no D-pad
    fieldTiles().forEach(t => { t.removeAttribute('data-dwell'); gate(t, 'modal', true); wake(t); });
    // remote.js keeps its dashed D-pad outline on the field tile behind the overlay: hide it, restore on close
    const ff = field.querySelector('.tb-focus'); if (ff) { fieldFocus = ff; ff.classList.remove('tb-focus'); }
    home.classList.add('asClose'); home.setAttribute('aria-label', T.t(L.close));
    home.dataset.dwell = '800';   // same quick dwell as Close and as Home (one shared Home button everywhere)
    L0.el.hidden = false;
    // the layer's tiles (and Home-as-Close) wait a moment, then any of them under the resting wand
    // keeps sleeping until the wand leaves it, so a shaky hand can't choose by accident
    L0.tiles.forEach(t => gate(t, 'closed', false));
    arm();
    setK(L0.tiles[0]);
  }
  function arm() {
    const tiles = LAYERS[layer].tiles.concat(home);
    tiles.forEach(t => { wake(t); gate(t, 'unarmed', true); });
    clearTimeout(armTimer);
    armedAt = performance.now() + ARM_MS; blockFor(ARM_MS);
    armTimer = setTimeout(() => { sleepUnder(tiles); tiles.forEach(t => gate(t, 'unarmed', false)); if (lastInput === 'key') setK(kfocus); }, ARM_MS);
  }
  function closeLayer() {
    if (!layer) return;
    const L0 = LAYERS[layer];
    L0.el.hidden = true;
    L0.tiles.forEach(t => { gate(t, 'closed', true); gate(t, 'unarmed', false); wake(t); });
    gate(home, 'unarmed', false); wake(home);
    clearTimeout(armTimer); clearTimeout(sayTimer); sayPending = false;
    blockFor(500);   // a double press on Close must not also pick the animal behind it
    lastClosed = current ? current.id : null;
    layer = null; current = null;
    setK(null);
    document.body.classList.remove('modal');
    home.classList.remove('asClose'); home.setAttribute('aria-label', 'Home');
    home.dataset.dwell = '800';
    fieldTiles().forEach(t => { t.dataset.dwell = ''; gate(t, 'modal', false); });
    if (fieldFocus && fieldFocus.isConnected) fieldFocus.classList.add('tb-focus'); fieldFocus = null;
    try { speechSynthesis.cancel(); } catch (e) { }
    // the wand is now resting on Home or some animal: don't let it fire by itself
    sleepUnder(fieldTiles().concat(home));
    maybeParty();
  }

  // D-pad while a layer is open: we own the arrows/Enter (remote.js still holds its old focus on the field)
  const visibleDwell = () => [...document.querySelectorAll('[data-dwell]')].filter(el => el.offsetParent !== null);
  addEventListener('keydown', e => {
    lastInput = 'key';
    if (!layer) return;
    const k = e.key;
    // same arming as the pointer: a double press of OK that opened the card must not also press Hear
    if (k === 'Enter' || k === 'OK') { e.preventDefault(); e.stopImmediatePropagation(); if (kfocus && performance.now() >= armedAt) T.choose(kfocus); return; }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (!dir) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const list = visibleDwell(); if (!list.length) return;
    if (!kfocus || !list.includes(kfocus)) { setK(LAYERS[layer].tiles[0]); kfocus.classList.add('kfocus'); return; }
    // The card is tilted a little, so its tiles' boxes are a few px off-level: a big 'along'
    // threshold ignores that. Left/Right stay in the focused tile's row (Right from Close must not
    // land on the EN flag and switch the language by surprise); Up/Down move between rows.
    const r0 = kfocus.getBoundingClientRect(), c0 = [r0.left + r0.width / 2, r0.top + r0.height / 2];
    const sameRow = r => Math.abs(r.top + r.height / 2 - c0[1]) < Math.min(r.height, r0.height) / 2;
    let best = null, bd = 1e9;
    for (const el of list) {
      if (el === kfocus) continue;
      const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - c0[0], dy = r.top + r.height / 2 - c0[1];
      if (dir[0] && !sameRow(r)) continue;
      if (dir[1] && sameRow(r)) continue;
      const along = dx * dir[0] + dy * dir[1]; if (along <= 40) continue;
      const d = along + 2.5 * Math.abs(dx * dir[1] + dy * dir[0]);
      if (d < bd) { bd = d; best = el; }
    }
    setK(best || kfocus); kfocus.classList.add('kfocus');
  }, true);

  // ---------- the card ----------
  let sayTimer = 0;
  // a saturated version of the animal's pastel colour, for the card's edge (reads from the sofa)
  function strong(hex) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = Math.round(h * 60 + 360) % 360;
    // greys/blue-greys (elephant) still get a clear colour
    return d < 0.04 ? '#8a4dff' : `hsl(${h} 80% ${h > 60 && h < 200 ? 40 : 50}%)`;
  }
  function fillCard(a) {
    const n = nameOf(a);
    $('cardPic').innerHTML = `<span>${a.emoji}</span>`;
    $('cardPic').style.background = a.color;
    $('cardName').innerHTML = `<span class="first">${n[0]}</span>${n.slice(1)}`;
    $('cardFact').textContent = a[T.lang].fact;
    $('writeLetter').textContent = n[0].toUpperCase();
    $('card').style.setProperty('--edge', strong(a.color));
  }
  function sayCard() {
    if (!current) return;
    sayPending = false;
    T.speak(nameOf(current) + '. ' + current[T.lang].fact);
    const p = $('cardPic'); p.classList.remove('talk'); void p.offsetWidth; p.classList.add('talk');
  }
  function pick(el, a) {
    picking = true;
    const r = el.getBoundingClientRect(), p = T.pointer;
    burst(p.active ? p.x : r.left + r.width / 2, p.active ? p.y : r.top + r.height / 2);
    el.classList.add('picked');
    T.beep(1046, 90, 'triangle'); setTimeout(() => T.beep(1318, 110, 'triangle'), 80);
    setTimeout(() => { picking = false; el.classList.remove('picked'); if (!layer) openCard(a, r); }, 380);
  }
  function openCard(a, from) {
    current = a;
    fillCard(a);
    const c = $('card'); c.style.animation = 'none';
    // grow out of the chosen tile (the card sits centred, 262 px from the top)
    if (from) c.style.transformOrigin = `${from.left + from.width / 2 - (innerWidth - 1740) / 2}px ${from.top + from.height / 2 - 262}px`;
    else c.style.transformOrigin = '';
    void c.offsetWidth; c.style.animation = '';
    openLayer('card');
    const isNew = !seen.has(a.id);
    // the animal "says hello" first, then the name + fact are read
    const ms = voice(a.id);
    clearTimeout(sayTimer);
    sayTimer = setTimeout(sayCard, Math.max(500, ms + 150)); sayPending = true;
    if (isNew) {
      seen.add(a.id); saveSeen();
      const el = field.querySelector(`.animal[data-id="${a.id}"]`); if (el) el.classList.add('seen');
      confetti();
      setTimeout(flySticker, 650);
    }
  }
  // a star sticker flies from the card's picture to the counter, then the counter goes up
  function bumpCounter() {
    $('starCount').textContent = seen.size;
    $('starFill').style.transform = `scaleX(${(seen.size / (A.length || 1)).toFixed(3)})`;
    const st = $('stars'); st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop');
    [660, 880, 1100].forEach((f, i) => setTimeout(() => T.beep(f, 140, 'triangle'), i * 110));
  }
  function flySticker() {
    if (layer !== 'card') return bumpCounter();   // card already closed: just count it
    const from = $('cardPic').getBoundingClientRect(), to = $('stars').querySelector('.star').getBoundingClientRect();
    const s = document.createElement('div');
    s.className = 'sticker'; s.innerHTML = STAR;
    const x0 = from.left + from.width * 0.85, y0 = from.top + from.height * 0.15;
    s.style.transform = `translate(${x0}px, ${y0}px) scale(1.4)`;
    fx.appendChild(s);
    void s.offsetWidth;
    s.style.transform = `translate(${to.left + to.width / 2}px, ${to.top + to.height / 2}px) scale(.6) rotate(360deg)`;
    T.beep(990, 90, 'triangle');
    setTimeout(() => {
      s.remove(); bumpCounter();
    }, 920);
  }

  // ---------- all found: a trophy card (shown when the last card is closed) ----------
  function maybeParty() {
    if (seen.size < A.length || store.get(PARTY)) return;
    store.set(PARTY, '1');
    setTimeout(openTrophy, 350);
  }
  function openTrophy() {
    if (layer) return;
    $('trophyRow').innerHTML = A.map(a => `<span>${a.emoji}</span>`).join('');
    const c = $('trophyCard'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    openLayer('trophy');
    confetti(); setTimeout(confetti, 900);
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => T.beep(f, 220, 'triangle', 0.18), i * 160));
    setTimeout(() => { if (layer === 'trophy') T.speak(T.t(L.allDoneSay)); }, 800);
  }

  $('btnHear').addEventListener('choose', () => { if (layer === 'card') { clearTimeout(sayTimer); sayTimer = setTimeout(sayCard, voice(current.id) + 150); sayPending = true; } });
  $('btnYay').addEventListener('choose', closeLayer);
  $('btnClose').addEventListener('choose', () => { if (layer === 'card') closeLayer(); });
  $('btnWrite').addEventListener('choose', () => {
    if (layer !== 'card' || !current) return;
    location.href = '../letter-paint/index.html?animal=' + encodeURIComponent(current.id) + '&from=animal-cards';
  });
  const goHome = () => { location.href = '../../lab/index.html'; };
  home.addEventListener('choose', () => { if (layer) closeLayer(); else goHome(); });
  document.addEventListener('back', () => { if (layer) closeLayer(); else goHome(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (layer) closeLayer(); else goHome(); } });

  // ---------- dwell progress bar on the hovered tile (bigger cue than the pointer ring) ----------
  let hov = null, hovStart = 0, bar = null;
  function clearHov() { if (hov) hov.classList.remove('charging'); if (bar) bar.remove(); hov = null; bar = null; }
  (function tick(now) {
    // remote.js marks the tile under the pointer with .tb-hover (it already does the hit test)
    // (the shared Home button and PT/EN pill draw their own ring round the border: shared/remote.js)
    const t = document.querySelector('[data-dwell].tb-hover:not(.tb-home):not(.tb-seg)');
    if (t !== hov) { clearHov(); hov = t; hovStart = now; }
    if (hov) {
      if (!hov.isConnected) clearHov();
      else if (hov.hasAttribute('data-no-dwell')) { hovStart = now; if (bar) { bar.remove(); bar = null; } hov.classList.remove('charging'); }
      else {
        // remote.js restarts the dwell while the wand still travels (settle rule): follow its start time
        const p = (now - Math.max(hovStart, T.dwellStart || 0)) / (+(hov.dataset.dwell) || T.DWELL_MS);
        if (p >= 1) { if (bar) { bar.remove(); bar = null; } hov.classList.remove('charging'); hovStart = Infinity; }
        else if (p > 0.08) {
          if (!bar) { bar = document.createElement('div'); bar.className = 'prog'; bar.innerHTML = '<i></i>'; hov.appendChild(bar); hov.classList.add('charging'); }
          bar.firstChild.style.transform = `scaleX(${p.toFixed(3)})`;
        }
      }
    }
    requestAnimationFrame(tick);
  })(performance.now());

  // ---------- confetti (short-lived DOM bits) ----------
  const fx = $('fx');
  // Confetti falls inside the open layer, BEHIND the card (so the name + fact stay clean while they are read);
  // it shows in the dark margins around the card.
  function confetti() {
    const box = (layer && LAYERS[layer].el.querySelector('.confettiBox')) || fx;
    const cols = ['#ff6fb5', '#ffe14d', '#49b8ff', '#7be36b', '#ff8a5c', '#a66bff'];
    for (let i = 0; i < 36; i++) {
      const d = document.createElement('div');
      d.className = 'confetti';
      d.style.left = (Math.random() * 1920) + 'px';
      d.style.top = '-40px';
      d.style.background = cols[i % cols.length];
      d.style.setProperty('--dx', ((Math.random() - 0.5) * 300) + 'px');
      d.style.setProperty('--dy', (700 + Math.random() * 450) + 'px');
      d.style.setProperty('--r', (Math.random() * 1080 - 540) + 'deg');
      d.style.animationDelay = (Math.random() * 0.5) + 's';
      box.appendChild(d);
      setTimeout(() => d.remove(), 2300);
    }
  }

  // a ring of sparkles at the wand tip when an animal is chosen (short-lived nodes)
  function burst(x, y) {
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('div'), ang = i / 14 * Math.PI * 2, R = 150 + (i % 3) * 50;
      s.className = 'spark big'; s.innerHTML = SPARK.replace('COL', sparkCols[i % sparkCols.length]);
      s.style.display = 'block';
      fx.appendChild(s);
      const x0 = x - 32, y0 = y - 32;
      if (!s.animate) { setTimeout(() => s.remove(), 50); continue; }
      s.animate([{ transform: `translate(${x0}px,${y0}px) scale(.5)`, opacity: 1 }, { transform: `translate(${x0 + Math.cos(ang) * R * .7}px,${y0 + Math.sin(ang) * R * .7}px) scale(1.3) rotate(120deg)`, opacity: 1, offset: .6 }, { transform: `translate(${x0 + Math.cos(ang) * R}px,${y0 + Math.sin(ang) * R}px) scale(.6) rotate(180deg)`, opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => s.remove();
    }
  }

  // ---------- wand pointer with sparkle trail (a small reused pool, no new nodes per move) ----------
  const wand = $('wand');
  const SPARK = '<svg viewBox="0 0 20 20"><path d="M10 0 L12.5 7.5 L20 10 L12.5 12.5 L10 20 L7.5 12.5 L0 10 L7.5 7.5Z" fill="COL"/></svg>';
  const sparkCols = ['#ffe14d', '#fff', '#ff9ff3', '#8fe3ff'];
  const pool = [];
  for (let i = 0; i < 16; i++) { const s = document.createElement('div'); s.className = 'spark'; s.innerHTML = SPARK.replace('COL', sparkCols[i % sparkCols.length]); fx.appendChild(s); pool.push(s); }
  let pi = 0, lastSpark = 0, sx = 0, sy = 0;
  addEventListener('pointermove', e => {
    if (!e.isTrusted) return;   // refreshDwell()'s synthetic nudge: the wand stays put
    const x = e.clientX, y = e.clientY;
    wand.style.display = 'block';
    wand.style.transform = `translate(${x - 18}px, ${y - 18}px)`;
    const now = performance.now();
    if (now - lastSpark > 45 && Math.hypot(x - sx, y - sy) > 14) {
      lastSpark = now; sx = x; sy = y;
      const s = pool[pi = (pi + 1) % pool.length];
      const dx = (Math.random() - 0.5) * 60, dy = 20 + Math.random() * 40;
      const x0 = x - 13, y0 = y - 13;
      if (s.animate) {
        if (s._a) s._a.cancel();
        s.style.display = 'block';
        s._a = s.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)`, opacity: 1 }, { transform: `translate(${x0 + dx}px,${y0 + dy}px) scale(.1) rotate(160deg)`, opacity: 0 }], { duration: 700, easing: 'ease-out' });
        s._a.onfinish = () => { s.style.display = 'none'; s._a = null; };
      } else {
        s.style.setProperty('--x', x0 + 'px'); s.style.setProperty('--y', y0 + 'px');
        s.style.setProperty('--dx', dx + 'px'); s.style.setProperty('--dy', dy + 'px');
        s.classList.remove('go'); void s.offsetWidth; s.classList.add('go');
      }
    }
  }, { passive: true });

  // ---------- greeting (TVs may block speech before the first input: try again on first move/key) ----------
  let greeted = false;
  function greet() { if (!layer) T.speak(T.t(L.hello)); }
  function regreet() {
    if (greeted) return; greeted = true;
    removeEventListener('pointermove', regreet); removeEventListener('keydown', regreet);
    try { if (!speechSynthesis.speaking && !speechSynthesis.pending) greet(); } catch (e) { }
  }
  addEventListener('pointermove', regreet, { passive: true });
  addEventListener('keydown', regreet);

  // ---------- back from Letter Paint (the TV may restore this page from its back-forward cache) ----------
  // The restored page keeps its old card and pointer state: re-arm the open layer (tiles wait, then any
  // under the wand sleep) so nothing fires by itself, and drop a half-finished pick.
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    picking = false;
    field.querySelectorAll('.picked').forEach(el => el.classList.remove('picked'));
    blockFor(ARM_MS);
    if (layer) arm(); else sleepUnder(fieldTiles().concat(home));
  });

  // ---------- start ----------
  shown = pickAnimals();
  renderField();
  addEventListener('load', placeSky);
  setTimeout(greet, 600);
  if (seen.size >= A.length && !store.get(PARTY)) { store.set(PARTY, '1'); setTimeout(openTrophy, 900); }

  // test hook
  window.AnimalCards = {
    open: id => openCard(A.find(a => a.id === id)), close: closeLayer, layer: () => layer,
    seen: () => [...seen], shown: () => shown.map(a => a.id), trophy: openTrophy,
  };
})();
