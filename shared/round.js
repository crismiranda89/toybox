// Toybox round timer for the Wonder Lab games: each game is one gentle 20-minute round.
// Include after remote.js: <script src="../../shared/round.js"></script>
// - Only counts while the page is visible; time is kept per game in sessionStorage, so going to the
//   Lab and back (or a reload) continues the same round instead of starting a new one.
// - A thin sunny bar along the top edge fills as the round goes; one minute before the end a voice says so.
// - At the end: a celebration (stars, chime, "Great job!") and one big Home button. Nothing is lost:
//   the page gets a 'tb-roundend' event first (Magic Paint saves the drawing there).
// - Test with ?round=<seconds> (e.g. ?round=20).
(function () {
  const T = window.Toybox;
  const q = new URLSearchParams(location.search).get('round');
  const ROUND_MS = (q && +q > 0 ? +q : 20 * 60) * 1000;
  const WARN_MS = Math.min(60000, ROUND_MS / 4);
  const game = location.pathname.split('/').filter(Boolean).slice(-2, -1)[0] || 'game';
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
@keyframes tbFall{to{transform:translateY(1300px) rotate(360deg)}}`;
  document.head.appendChild(css);

  const bar = document.createElement('div'); bar.id = 'tb-round';
  const end = document.createElement('div'); end.id = 'tb-roundEnd';
  end.innerHTML = `<div class="big">🌟</div><h1></h1><p></p>
<div class="home" data-dwell="1200"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 30 L32 10 L56 30 V54 H40 V38 H24 V54 H8 Z" fill="#fff"/></svg><span></span></div>`;
  const words = () => {
    end.querySelector('h1').textContent = T.t({ pt: 'Muito bem!', en: 'Great job!' });
    end.querySelector('p').textContent = T.t({ pt: 'Hora de uma pausa.', en: 'Time for a little break.' });
    end.querySelector('.home span').textContent = T.t({ pt: 'Início', en: 'Home' });
  };
  words(); document.addEventListener('langchange', words);
  end.querySelector('.home').addEventListener('choose', () => {
    sessionStorage.removeItem(KEY);            // the next visit is a fresh round
    location.href = '../../lab/index.html';
  });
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
    document.querySelectorAll('[data-dwell]').forEach(el => { if (!end.contains(el)) el.setAttribute('data-no-dwell', ''), el.setAttribute('data-dpad-skip', ''); });
    end.classList.add('on');
    chime(); stars();
    T.speak(T.t({ pt: 'Muito bem! Hora de uma pausa.', en: 'Great job! Time for a little break.' }));
  }
  function tick() {
    const now = performance.now();
    if (!over && document.visibilityState === 'visible') used += Math.min(now - last, 2000);   // a frozen tab does not count
    last = now;
    sessionStorage.setItem(KEY, String(Math.round(used)));
    bar.style.width = Math.min(100, used / ROUND_MS * 100) + '%';
    if (!warned && used >= ROUND_MS - WARN_MS) {
      warned = true; T.beep(660, 200, 'triangle', 0.1);
      T.speak(T.t(WARN_MS >= 60000 ? { pt: 'Mais um minuto!', en: 'One more minute!' } : { pt: 'Quase a acabar!', en: 'Almost done!' }));
    }
    if (!over && used >= ROUND_MS) finish();
  }
  setInterval(tick, 1000);
  T.round = { get used() { return used; }, ROUND_MS, finish };
})();
