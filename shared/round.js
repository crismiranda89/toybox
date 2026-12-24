// Toybox round timer for the Wonder Lab games: each game is one gentle 20-minute round.
// Include after remote.js: <script src="../../shared/round.js"></script>
// - Only counts while the page is visible; time is kept per game in sessionStorage, so going to the
//   Lab and back (or a reload) continues the same round instead of starting a new one.
// - A thin sunny bar along the top edge fills as the round goes; one minute before the end a voice says so.
// - At the end: a celebration (stars, chime, "Great job!") and one big Home button. Nothing is lost:
//   the page gets a 'tb-roundend' event first (Magic Paint saves the drawing there).
// - Voice: recorded clips in shared/sounds/<line>-<en|pt>.mp3 (Kokoro EN, pt-PT Duarte; tools/round-voice.py) and a
//   jingle (yay.mp3, ACE-Step; tools/round-sfx.py), in the chosen language. TVs often have no speech voices.
// - Grown-ups: a small dark button on the end screen asks the Pulse Rail quiz ("What is the meaning of the
//   universe?", 42, typed with the number keys or the on-screen pad) and gives a fresh 20 minutes.
//   A gate for small children, not security: the answer lives in this file.
// - Test with ?round=<seconds> (e.g. ?round=20).
(function () {
  const T = window.Toybox;
  const q = new URLSearchParams(location.search).get('round');
  const ROUND_MS = (q && +q > 0 ? +q : 20 * 60) * 1000;
  const WARN_MS = Math.min(60000, ROUND_MS / 4);
  const game = location.pathname.split('/').filter(Boolean).slice(-2, -1)[0] || 'game';
  const ANSWER = '42';
  const SND = (document.currentScript && document.currentScript.src || '').replace(/round\.js.*$/, 'sounds/');
  const clips = {};
  function clip(name) { return clips[name] || (clips[name] = Object.assign(new Audio(SND + name + '.mp3'), { preload: 'auto' })); }
  // play a recorded line in the current language; fall back to the TV's speech voice if the file cannot play
  function say(line, text) {
    if (T.hush) T.hush(); else try { speechSynthesis.cancel(); } catch (e) { }
    const a = clip(line + '-' + (T.lang === 'pt' ? 'pt' : 'en'));
    a.currentTime = 0;
    const p = a.play(); if (p && p.catch) p.catch(() => T.speak(T.t(text)));
  }
  function sfx(name, vol) { const a = clip(name); a.volume = vol; a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => { }); return p; }
  const KEY = 'tb.round.' + game + (q ? '.test' : '');
  let used = +(sessionStorage.getItem(KEY) || 0), last = performance.now(), warned = used >= ROUND_MS - WARN_MS, over = false;

  const css = document.createElement('style');
  css.textContent = `
#tb-round{position:fixed;left:0;top:0;height:8px;width:0;z-index:60;pointer-events:none;border-radius:0 6px 6px 0;
  background:linear-gradient(90deg,#ffe14d,#ffb703);box-shadow:0 0 8px #ffd16688;transition:width 1s linear}
#tb-roundEnd{position:fixed;inset:0;z-index:9000;display:none;flex-direction:column;align-items:center;justify-content:center;gap:36px;
  background:radial-gradient(circle at 50% 40%,#3b2f8fee,#140c38f5);color:#fff;font:inherit;text-align:center;overflow:hidden}
#tb-roundEnd.on{display:flex;animation:tbFade .8s ease-out}
@keyframes tbFade{from{opacity:0}to{opacity:1}}
#tb-roundEnd .big{font-size:120px;line-height:1}
#tb-roundEnd h1{margin:0;font-size:96px;font-weight:800;text-shadow:0 6px 0 #0004}
#tb-roundEnd p{margin:0;font-size:52px;opacity:.9}
#tb-roundEnd .home{display:flex;align-items:center;gap:24px;padding:28px 64px;border-radius:40px;background:#ff7a59;
  font-size:64px;font-weight:800;box-shadow:0 10px 0 #c4502f;margin-top:12px}
#tb-roundEnd .home svg{width:84px;height:84px}
#tb-roundEnd .star{position:absolute;top:-80px;font-size:64px;pointer-events:none;animation:tbFall linear forwards}
@keyframes tbFall{to{transform:translateY(1300px) rotate(360deg)}}
#tb-roundEnd .grown{position:absolute;right:28px;bottom:28px;padding:16px 26px;border-radius:24px;background:#0d0d1e;color:#9ab;
  font-size:30px;font-weight:800;border:3px solid #3de8ff55;display:flex;align-items:center;gap:12px}
#tb-pin{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#0a081ed9;z-index:2}
#tb-pin.on{display:flex}
#tb-pin .box{background:#0d0d1e;border:4px solid #3de8ff55;border-radius:32px;padding:36px 48px;text-align:center;box-shadow:0 0 60px #3de8ff33}
#tb-pin .q{font-size:44px;font-weight:800;color:#3de8ff;margin-bottom:8px}
#tb-pin .qs{font-size:26px;color:#9ab;margin-bottom:24px}
#tb-pin .shown{display:flex;justify-content:center;gap:12px;margin-bottom:24px}
#tb-pin .dig{width:76px;height:96px;border-radius:16px;background:#1a1a33;border:3px solid #3de8ff66;font-size:64px;font-weight:800;line-height:90px}
#tb-pin .dig.empty{opacity:.35}
#tb-pin .pad{display:grid;grid-template-columns:repeat(4,120px);gap:14px;justify-content:center}
#tb-pin .k{height:96px;border-radius:18px;background:#1d1d3a;font-size:48px;font-weight:800;display:flex;align-items:center;justify-content:center}
#tb-pin .k.ok{background:#1b8f5a}#tb-pin .k.del{background:#5a1d2b}#tb-pin .k.back{background:#3a3a5a;font-size:34px}
#tb-pin .msg{height:40px;margin-top:18px;font-size:30px;color:#ff8fa8}#tb-pin .msg.go{color:#6dffb0}
#tb-pin .shake{animation:tbSh .4s}@keyframes tbSh{0%,100%{transform:none}20%,60%{transform:translateX(-20px)}40%,80%{transform:translateX(20px)}}`;
  document.head.appendChild(css);

  const bar = document.createElement('div'); bar.id = 'tb-round';
  const end = document.createElement('div'); end.id = 'tb-roundEnd';
  end.innerHTML = `<div class="big">🌟</div><h1></h1><p></p>
<div class="home" data-dwell="1200"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 30 L32 10 L56 30 V54 H40 V38 H24 V54 H8 Z" fill="#fff"/></svg><span></span></div>
<div class="grown" data-dwell="2000" data-dpad-skip>🔒 <span></span></div>
<div id="tb-pin"><div class="box"><div class="q"></div><div class="qs"></div><div class="shown"></div><div class="pad"></div><div class="msg"></div></div></div>`;
  const words = () => {
    end.querySelector('h1').textContent = T.t({ pt: 'Muito bem!', en: 'Great job!' });
    end.querySelector('p').textContent = T.t({ pt: 'Hora de uma pausa.', en: 'Time for a little break.' });
    end.querySelector('.home span').textContent = T.t({ pt: 'Início', en: 'Home' });
    end.querySelector('.grown span').textContent = T.t({ pt: 'Crescidos', en: 'Grown-ups' });
    end.querySelector('#tb-pin .q').textContent = T.t({ pt: 'Qual é o sentido do universo?', en: 'What is the meaning of the universe?' });
    end.querySelector('#tb-pin .qs').textContent = T.t({ pt: 'Só para crescidos. Escreve a resposta com os números.', en: 'Grown-ups only. Type the answer with the number keys.' });
  };
  words(); document.addEventListener('langchange', words);
  end.querySelector('.home').addEventListener('choose', () => {
    sessionStorage.removeItem(KEY);            // the next visit is a fresh round
    location.href = '../../lab/index.html';
  });

  // ---- grown-ups: the meaning-of-the-universe quiz gives a fresh round ----
  const pin = end.querySelector('#tb-pin'), pad = pin.querySelector('.pad'), shown = pin.querySelector('.shown'), msg = pin.querySelector('.msg');
  let entry = '';
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫', 'OK', '✕'].forEach(t => {
    const b = document.createElement('div');
    b.className = 'k' + (t === 'OK' ? ' ok' : t === '⌫' ? ' del' : t === '✕' ? ' back' : '');
    b.textContent = t === '✕' ? T.t({ pt: 'Voltar', en: 'Back' }) : t; b.dataset.dwell = '1200';
    if (t === '✕') b.style.gridColumn = 'span 4';
    b.addEventListener('choose', () => press(t)); pad.appendChild(b);
  });
  function draw() { let h = ''; for (let i = 0; i < Math.max(2, entry.length); i++) h += `<div class="dig${entry[i] ? '' : ' empty'}">${entry[i] || '·'}</div>`; shown.innerHTML = h; }
  function press(t) {
    if (t === '✕') return closePin();
    if (t === '⌫') { entry = entry.slice(0, -1); msg.textContent = ''; }
    else if (t === 'OK') return check(true);
    else if (entry.length < 4) { entry += t; msg.textContent = ''; }
    draw(); check(false);
  }
  function check(final) {
    if (entry === ANSWER) { msg.className = 'msg go'; msg.textContent = T.t({ pt: 'Certo! Não entres em pânico…', en: 'Correct! Don\'t panic…' }); setTimeout(again, 600); return; }
    if (final || entry.length >= 4) {
      msg.className = 'msg'; msg.textContent = entry ? T.t({ pt: 'Não é bem! Pede a um crescido.', en: 'Not quite! Ask a grown-up.' }) : T.t({ pt: 'Escreve a resposta primeiro', en: 'Type the answer first' });
      const b = pin.querySelector('.box'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      entry = ''; draw();
    }
  }
  function openPin() { entry = ''; draw(); msg.textContent = ''; pin.classList.add('on'); end.querySelectorAll('.home,.grown').forEach(el => el.setAttribute('data-no-dwell', '')); }
  function closePin() { pin.classList.remove('on'); end.querySelectorAll('.home,.grown').forEach(el => el.removeAttribute('data-no-dwell')); }
  end.querySelector('.grown').addEventListener('choose', openPin);
  addEventListener('keydown', e => {
    if (!pin.classList.contains('on')) { if (over && /^[0-9]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); openPin(); press(e.key); } return; }
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); press(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); entry ? press('⌫') : closePin(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePin(); }
  }, true);
  // a fresh round: the overlay goes, the page's buttons work again
  function again() {
    closePin(); end.classList.remove('on'); over = false;
    used = 0; warned = WARN_MS >= ROUND_MS; sessionStorage.setItem(KEY, '0');
    document.querySelectorAll('[data-tb-round-off]').forEach(el => { el.removeAttribute('data-tb-round-off'); el.removeAttribute('data-no-dwell'); el.removeAttribute('data-dpad-skip'); });
    sfx('yay', 0.5); say('more', { pt: 'Boa! Mais tempo para brincar!', en: 'Yay! More time to play!' });
    document.dispatchEvent(new CustomEvent('tb-roundagain'));
  }

  addEventListener('DOMContentLoaded', () => { document.body.append(bar, end); tick(); });

  function chime() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => T.beep(f, 260, 'triangle', 0.12), i * 160)); }
  function stars() {
    const pick = ['⭐', '🌟', '✨', '💛', '🎈'];
    for (let i = 0; i < 28; i++) {
      const s = document.createElement('div'); s.className = 'star';
      s.textContent = pick[i % pick.length];
      s.style.left = (Math.random() * 100) + '%';
      s.style.animationDuration = (3 + Math.random() * 3) + 's';
      s.style.animationDelay = (Math.random() * 2) + 's';
      end.appendChild(s); setTimeout(() => s.remove(), 8000);
    }
  }
  function finish() {
    over = true;
    document.dispatchEvent(new CustomEvent('tb-roundend'));
    // only the Home button can be chosen now (pointer: the overlay covers everything; D-pad: skip the rest)
    document.querySelectorAll('[data-dwell]').forEach(el => {
      if (end.contains(el) || el.hasAttribute('data-no-dwell') || el.hasAttribute('data-dpad-skip')) return;
      el.setAttribute('data-tb-round-off', ''); el.setAttribute('data-no-dwell', ''); el.setAttribute('data-dpad-skip', '');
    });
    end.classList.add('on'); stars();
    const j = sfx('yay', 0.55);
    const talk = () => say('end', { pt: 'Muito bem! Agora, hora de uma pausa.', en: 'Great job! Time for a little break.' });
    if (j && j.then) j.then(() => setTimeout(talk, 1800), () => { chime(); setTimeout(talk, 900); }); else { chime(); talk(); }
  }
  function tick() {
    const now = performance.now();
    if (!over && document.visibilityState === 'visible') used += Math.min(now - last, 2000);   // a frozen tab does not count
    last = now;
    sessionStorage.setItem(KEY, String(Math.round(used)));
    bar.style.width = Math.min(100, used / ROUND_MS * 100) + '%';
    if (!warned && used >= ROUND_MS - WARN_MS) {
      warned = true; T.beep(660, 200, 'triangle', 0.1);
      say('warn', { pt: 'Só mais um minuto!', en: 'One more minute!' });
    }
    if (!over && used >= ROUND_MS) finish();
  }
  setInterval(tick, 1000);
  T.round = { get used() { return used; }, ROUND_MS, finish };
})();
