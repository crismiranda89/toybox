// Only with ?level=santa&review=1: a time bar to look at the landing. Play, pause, slow motion, forwards and backwards, one picture at a time.
// Keys: space = play or pause, left/right = one picture, up/down = one second, 1 2 3 = speed.
import { FLY, DOWN, STOP, UP } from './santa-house.js';
const LEAVE = 14, END = LEAVE + UP, MARKS = [[0, 'Globe'], [FLY, 'Flying in'], [DOWN, 'Touchdown'], [STOP + .7, 'Presents'], [LEAVE, 'Take-off']], SPEEDS = [1, .5, .25];

export function makeReview(stage) {
  const R = { t: 0, play: true, speed: 1, seek(t) { R.t = Math.max(0, Math.min(END, t)); } }, el = document.createElement('div'), css = document.createElement('style');
  css.textContent = `.tb-bar, .hit.trip { display: none !important; }
    #rv { position: absolute; left: 60px; right: 60px; bottom: 14px; z-index: 40; padding: 10px 24px 12px; border-radius: 30px; background: rgba(8,14,40,.92); border: 3px solid rgba(255,214,110,.75); color: #fff; font: 700 22px system-ui, sans-serif; }
    #rv .r { display: flex; align-items: center; gap: 14px; } #rv button { font: inherit; color: #fff; background: rgba(255,255,255,.12); border: 2px solid rgba(255,255,255,.25); border-radius: 18px; padding: 7px 16px; cursor: pointer; } #rv button.on { background: #ffd66e; color: #17204a; }
    #rv.off { padding: 6px 20px; left: auto; } #rv.off > .b, #rv.off button:not(.h), #rv.off output { display: none; } #rv .p { min-width: 96px; } #rv output { margin-left: auto; font-variant-numeric: tabular-nums; } #rv .b { position: relative; height: 62px; } #rv input { position: absolute; left: 0; top: 4px; width: 100%; height: 30px; margin: 0; accent-color: #ffd66e; cursor: pointer; }
    #rv .m { position: absolute; top: 30px; font-size: 20px; color: #ffe6a3; background: none; border: 0; padding: 4px 0; white-space: nowrap; }`;
  el.id = 'rv'; el.innerHTML = `<div class="b"><input type="range" min="0" max="${END}" step="0.01" value="0" aria-label="Time">${MARKS.map(([t, n]) => `<button class="m" data-t="${t}" style="left:calc(${t / END * 100}% + ${20 - 40 * t / END}px)">${n}</button>`).join('')}</div>
    <div class="r"><button class="p"></button><button data-d="-1">−1 s</button><button data-d="-0.04">◂ step</button><button data-d="0.04">step ▸</button><button data-d="1">+1 s</button>${SPEEDS.map(s => `<button data-s="${s}">${{ 1: 'Normal', .5: 'Half speed', .25: 'Slow' }[s]}</button>`).join('')}<output></output><button class="h">Hide bar</button><button class="x">Close</button></div>`;
  document.head.appendChild(css); stage.appendChild(el);
  const bar = el.querySelector('input'), p = el.querySelector('.p'), out = el.querySelector('output');
  const step = d => { R.play = false; R.seek(R.t + d); }, toggle = () => { if (!R.play && R.t >= END) R.t = 0; R.play = !R.play; };
  bar.addEventListener('input', () => { R.play = false; R.seek(+bar.value); });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b === p) toggle(); else if (b.className === 'x') close(); else if (b.className === 'h') b.textContent = el.classList.toggle('off') ? 'Time bar' : 'Hide bar'; else if (b.dataset.t) R.seek(+b.dataset.t); else if (b.dataset.d) step(+b.dataset.d); else R.speed = +b.dataset.s; });
  // Close, or Back on the remote: the normal Santa mode again. The wheel must not leave Santa mode with the bar still up.
  const close = () => { const q = new URLSearchParams(location.search); q.delete('review'); q.set('level', 'santa'); location.search = q; };
  document.addEventListener('back', close); stage.addEventListener('wheel', e => e.stopPropagation());
  addEventListener('keydown', e => {
    const f = { ' ': toggle, ArrowLeft: () => step(-.04), ArrowRight: () => step(.04), ArrowDown: () => step(-1), ArrowUp: () => step(1), 1: () => R.speed = 1, 2: () => R.speed = .5, 3: () => R.speed = .25 }[e.key];
    if (f) { e.preventDefault(); e.stopImmediatePropagation(); f(); }
  }, true);
  // → [seconds since the landing began, seconds since he left or -1]
  R.tick = dt => {
    if (R.play) { R.seek(R.t + dt * R.speed); if (R.t >= END) R.play = false; }
    bar.value = R.t; p.textContent = R.play ? 'Pause' : 'Play'; out.textContent = `${R.t.toFixed(2)} s of ${END.toFixed(1)}`; el.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', +b.dataset.s === R.speed));
    return [R.t, R.t > LEAVE ? R.t - LEAVE : -1];
  };
  return R;
}
