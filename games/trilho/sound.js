// Turma do Trilho: recorded voice (pt-PT; English uses the TV voice), sound effects and original music made note by note.
(() => {
  const T = window.Toybox, Q = new URLSearchParams(location.search), AUTO = Q.has('auto');
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null, LINES = {}, cur = null, token = 0, talking = false, musicOut = null;
  const bufs = {};
  function ctx() {
    if (!ac && AC) try { ac = new AC(); musicOut = ac.createGain(); musicOut.gain.value = .5; musicOut.connect(ac.destination); } catch (e) { }
    if (ac && ac.state === 'suspended') ac.resume(); return ac;
  }
  ['pointerdown', 'keydown', 'click'].forEach(ev => addEventListener(ev, ctx, { capture: true }));
  const ready = fetch('lines.json').then(r => r.json()).then(d => { LINES = d; }).catch(() => { });
  const load = n => bufs[n] = bufs[n] || fetch('audio/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : null)
    .then(a => a && ctx() ? new Promise(ok => ac.decodeAudioData(a, ok, () => ok(null))) : null).catch(() => null);
  const line = k => LINES[k] ? LINES[k][T.lang === 'en' ? 1 : 0] : '';
  function hush() { token++; if (cur) try { cur.stop(); } catch (e) { } cur = null; talking = false; try { speechSynthesis.cancel(); } catch (e) { } }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function say(...keys) {                               // clips in order; a new say() cuts the old one
    hush(); const my = token; await ready;
    for (const k of keys) {
      if (my !== token) return; if (typeof k === 'number') { await wait(k); continue; }
      if (AUTO) continue;
      talking = true;
      const b = T.lang === 'en' ? null : await load(k);
      if (my !== token) return;
      if (b && ac) { const s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); cur = s; s.start(); await wait(b.duration * 1000 + 60); }
      else { T.speak(line(k), T.lang); await wait(400 + line(k).split(' ').length * 330); }
      if (my === token) talking = false;
    }
  }

  // ---------- effects ----------
  const b = (f, ms, w = 'sine', v = .1, at = 0) => at ? setTimeout(() => T.beep(f, ms, w, v), at) : T.beep(f, ms, w, v);
  const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319]; let comboT = 0, combo = 0;
  const sfx = {
    jump() { b(380, 70, 'sine', .07); b(560, 90, 'sine', .06, 50); },
    land() { }, spring() { b(300, 90, 'triangle', .12); b(620, 120, 'triangle', .1, 70); b(930, 120, 'sine', .07, 150); },
    splash() { b(210, 120, 'sine', .14); b(140, 180, 'sine', .1, 80); }, bubble() { b(420, 120, 'sine', .08, 160); b(620, 140, 'sine', .07, 300); },
    pop() { b(980, 50, 'sine', .1); }, smash() { b(130, 130, 'square', .07); b(90, 180, 'square', .05, 90); },
    button() { b(330, 90, 'triangle', .12); b(494, 90, 'triangle', .1, 100); b(659, 200, 'triangle', .1, 200); },
    power() { [523, 659, 784, 1047].forEach((f, i) => b(f, 120, 'triangle', .1, i * 80)); },
    item() { b(784, 110, 'triangle', .12); b(1047, 110, 'triangle', .12, 100); b(1319, 220, 'triangle', .1, 200); },
    star() { const n = performance.now(); combo = n - comboT < 900 ? combo + 1 : 0; comboT = n; b(NOTES[Math.min(7, combo)], 80, 'sine', .07); },
    goal() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => b(f, 170, 'triangle', .12, i * 130)); }, tick() { b(700, 40, 'sine', .06); },
  };

  // ---------- music: 1-7 = the scale, a-g = one octave up, '.' = rest; 8 half-beats a bar, form A A B A ----------
  const SONGS = {
    meadow: { bpm: 126, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], w: 'triangle', len: .22, A: '3.5.a.5. 6.5.4.2. 3.5.a.b. a...5...', B: '4.6.a.6. 5.3.5... 4.6.5.4. 2...5...', ca: [1, 4, 1, 5], cb: [4, 1, 4, 5] },
    beach: { bpm: 112, root: 65, scale: [0, 2, 4, 5, 7, 9, 11], w: 'triangle', len: .16, A: '5..5.6.5 3...1.2. 3..3.4.3 2.......', B: '6..6.a.6 5...3.5. 4..3.2.4 5.......', ca: [1, 6, 4, 5], cb: [4, 1, 2, 5] },
    forest: { bpm: 92, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], w: 'sine', len: .5, A: 'a...5.3. 4...2... 3.4.5.7. 5.......', B: 'c.b.a... b.a.7... a.7.5.4. 5.......', ca: [1, 4, 3, 5], cb: [3, 7, 4, 1] },
    snow: { bpm: 104, root: 67, scale: [0, 2, 4, 5, 7, 9, 11], w: 'sine', len: .45, A: 'a.5.3.5. a.5.4.5. 6.4.2.4. 3...1...', B: '4.4.6.a. 5.5.3... 4.4.6.4. 5...7...', ca: [1, 4, 2, 1], cb: [4, 1, 4, 5] },
    sky: { bpm: 100, root: 62, scale: [0, 2, 4, 6, 7, 9, 11], w: 'sine', len: .6, A: '5...a.b. c...b... a.5.6... 5.......', B: '6...b.a. 5...3... 4.5.6.a. b.......', ca: [1, 2, 6, 5], cb: [2, 1, 4, 5] },
  };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  let song = null, step = 0, nextT = 0, on = true; try { on = localStorage.getItem('trilho.music') !== '0'; } catch (e) { }
  function note(m, at, len, w, v) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = w; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .012); g.gain.exponentialRampToValueAtTime(.0008, at + len + .12);
    o.connect(g); g.connect(musicOut); o.start(at); o.stop(at + len + .15);
  }
  setInterval(() => {
    if (!song || !on || AUTO || !ac || ac.state !== 'running' || document.hidden) { nextT = 0; return; }
    musicOut.gain.setTargetAtTime(talking ? .16 : .5, ac.currentTime, .12);
    if (!nextT || nextT < ac.currentTime) nextT = ac.currentTime + .06;
    const s = song, h = 30 / s.bpm, deg = d => s.root + s.scale[(d - 1) % 7] + 12 * Math.floor((d - 1) / 7);
    while (nextT < ac.currentTime + .35) {
      const part = Math.floor(step / 32) % 4, B = part === 2, i = step % 32, c = (B ? s.tb : s.ta)[i], ch = (B ? s.cb : s.ca)[i >> 3];
      if (c !== '.') note(deg(c > '9' ? c.charCodeAt(0) - 89 : +c), nextT, s.len, s.w, .17);
      if (i % 8 === 0) note(deg(ch) - 24, nextT, .5, 'triangle', .2); if (i % 8 === 4) note(deg(ch + 4) - 24, nextT, .35, 'triangle', .14);
      if (i % 4 === 2) [0, 2, 4].forEach(k => note(deg(ch + k) - 12, nextT, .12, 'sine', .05));
      step++; nextT += h;
    }
  }, 90);
  Object.values(SONGS).forEach(s => { s.ta = s.A.replace(/ /g, ''); s.tb = s.B.replace(/ /g, ''); });
  window.TrilhoSound = { say, hush, sfx, load, line, ready,
    play(id) { const s = SONGS[id] || null; if (s !== song) { song = s; step = 0; nextT = 0; } },
    get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('trilho.music', on ? '1' : '0'); } catch (e) { } return on; }, SONGS };
})();
