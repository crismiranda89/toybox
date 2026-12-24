// Only with ?level=santa&review=1: a clock for Santa's whole night, in Lisbon time. It starts over Spain; one second is one minute.
// Drag the line or press an hour on it, or use the buttons. Keys: space = play or pause, left/right = 1 minute, up/down = 1 hour, 1 2 3 = speed.
import { UP } from './santa-house.js';
const START = 8.2, END = 34.4, SPAIN = 22.57, LAND = 23, LEAVE = 23.3, GONE = LEAVE + UP / 60;   // hours after 24 Dec 00:00
// the line gives the last half hour before the landing more room than the rest of the night: [hour, place on the line]
const LINE = [[START, 0], [20.8, .28], [SPAIN, .44], [23.4, .8], [END, 1]];
const MARKS = [[9, 'Pacific'], [12, 'Sydney'], [15, 'China'], [18, 'India'], [21, 'Europe'], [SPAIN, 'Spain'], [22.72, 'Lisbon'], [LAND, 'Landing'], [LEAVE, 'Take-off'], [24, 'Azores'], [28, 'New York'], [32, 'Alaska']];
const SPEEDS = [[.25, 'Slow'], [1, 'Normal'], [10, 'Fast']];
const along = (x, a, b) => { for (let i = 1; i < LINE.length; i++) if (x <= LINE[i][a] || i === LINE.length - 1) { const p = LINE[i - 1], q = LINE[i]; return p[b] + (q[b] - p[b]) * (x - p[a]) / (q[a] - p[a]); } };
const hhmm = h => { const m = Math.floor(h * 60 + .01) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export function makeReview(stage) {
  let sought = -1e9; const R = { h: SPAIN, play: true, speed: 1, seek(h) { R.h = Math.max(START, Math.min(END, h)); sought = performance.now(); } };
  const el = document.createElement('div'), css = document.createElement('style');
  css.textContent = `.tb-bar, .hit.trip, .sa-info { display: none !important; }
    #rv { position: absolute; left: 50px; right: 50px; bottom: 14px; z-index: 40; padding: 14px 26px 16px; border-radius: 34px; background: rgba(8,14,40,.92); border: 3px solid rgba(255,214,110,.75); color: #fff; font: 700 25px system-ui, sans-serif; }
    #rv button { font: inherit; color: #fff; cursor: pointer; } #rv .r { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 8px; }
    #rv .r button { height: 74px; padding: 0 19px; background: rgba(255,255,255,.12); border: 2px solid rgba(255,255,255,.25); border-radius: 22px; white-space: nowrap; } #rv .r button:hover { border-color: #ffd66e; } #rv .r button.on, #rv .r .p { background: #ffd66e; color: #17204a; } #rv .p { min-width: 118px; }
    #rv time { min-width: 236px; text-align: center; font-size: 74px; line-height: .92; font-variant-numeric: tabular-nums; color: #ffe6a3; } #rv time i { display: block; font: 600 20px/1.3 system-ui, sans-serif; color: #cfd8ff; }
    #rv .b { position: relative; height: 108px; margin: 0 40px; } #rv .l { position: absolute; left: 0; right: 0; top: 0; height: 40px; cursor: pointer; touch-action: none; } #rv .l::before { content: ''; position: absolute; left: 0; right: 0; top: 15px; height: 10px; border-radius: 5px; background: rgba(255,255,255,.22); }
    #rv .l u { position: absolute; left: 0; top: 15px; height: 10px; border-radius: 5px; background: #ffd66e; } #rv .l b { position: absolute; top: 2px; width: 36px; height: 36px; margin-left: -18px; border-radius: 50%; background: #fff; border: 5px solid #ffd66e; box-sizing: border-box; }
    #rv .m { position: absolute; top: 42px; width: 112px; height: 62px; margin-left: -56px; padding: 0; background: none; border: 0; border-radius: 14px; font-size: 24px; line-height: 1.15; } #rv .m i { display: block; font: 600 19px/1.2 system-ui, sans-serif; color: #cfd8ff; } #rv .m:hover { background: rgba(255,214,110,.22); } #rv .m.on { color: #ffd66e; }
    #rv.off { left: auto; padding: 8px 14px; } #rv.off .b, #rv.off .r > :not(time):not(.h):not(.p) { display: none; } #rv.off .r { margin: 0; }`;
  el.id = 'rv'; el.innerHTML = `<div class="b"><div class="l"><u></u><b></b></div>${MARKS.map(([h, n]) => `<button class="m" data-h="${h}" style="left:${along(h, 0, 1) * 100}%">${hhmm(h)}<i>${n}</i></button>`).join('')}</div>
    <div class="r"><button class="p"></button><button data-d="-60">−1 h</button><button data-d="-10">−10 min</button><button data-d="-1">−1 min</button><time><span></span><i></i></time><button data-d="1">+1 min</button><button data-d="10">+10 min</button><button data-d="60">+1 h</button>${SPEEDS.map(([s, n]) => `<button data-s="${s}">${n}</button>`).join('')}<button class="h">Hide</button><button class="x">Close</button></div>`;
  document.head.appendChild(css); stage.appendChild(el);
  const $ = s => el.querySelector(s), line = $('.l'), knob = $('.l b'), fill = $('.l u'), p = $('.p'), face = $('time span'), day = $('time i'), marks = [...el.querySelectorAll('.m')], set = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  const toggle = () => { if (!R.play && R.h >= END) R.seek(SPAIN); R.play = !R.play; }, by = min => R.seek(R.h + min / 60);
  const drag = e => { const b = line.getBoundingClientRect(); R.seek(along(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), 1, 0)); }; let held = false;
  line.addEventListener('pointerdown', e => { held = true; try { line.setPointerCapture(e.pointerId); } catch (x) {} drag(e); });
  line.addEventListener('pointermove', e => { if (held) drag(e); }); for (const n of ['pointerup', 'pointercancel']) line.addEventListener(n, () => { held = false; });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b === p) toggle(); else if (b.className === 'x') close(); else if (b.className === 'h') b.textContent = el.classList.toggle('off') ? 'Show' : 'Hide'; else if (b.dataset.h) R.seek(+b.dataset.h); else if (b.dataset.d) by(+b.dataset.d); else R.speed = +b.dataset.s; });
  // Close, or Back on the remote: the normal Santa mode again. The wheel must not leave Santa mode with the bar still up.
  const close = () => { const q = new URLSearchParams(location.search); q.delete('review'); q.set('level', 'santa'); location.search = q; };
  document.addEventListener('back', close); stage.addEventListener('wheel', e => e.stopPropagation());
  addEventListener('keydown', e => {
    const f = { ' ': toggle, ArrowLeft: () => by(-1), ArrowRight: () => by(1), ArrowDown: () => by(-60), ArrowUp: () => by(60), 1: () => R.speed = .25, 2: () => R.speed = 1, 3: () => R.speed = 10 }[e.key];
    if (f) { e.preventDefault(); e.stopImmediatePropagation(); f(); }
  }, true);
  // → h: the hour; land: null, or [seconds since the landing began, seconds since he left or -1]; still: someone has just moved the clock
  R.tick = dt => {
    // fast slows down for the landing, or it would be over in two seconds
    if (R.play && !held) { const v = R.h > LAND - .06 && R.h < GONE ? Math.min(1, R.speed) : R.speed; R.h = Math.min(END, R.h + dt * v / 60); if (R.h >= END) R.play = false; }
    const x = along(R.h, 0, 1) * 100, at = MARKS.reduce((a, m, i) => R.h >= m[0] - .001 ? i : a, -1); knob.style.left = fill.style.width = x.toFixed(2) + '%'; marks.forEach((n, i) => n.classList.toggle('on', i === at));
    set(p, R.play ? 'Pause' : 'Play'); set(face, hhmm(R.h)); set(day, `${R.h < 24 ? '24' : '25'} Dec, Lisbon time`); el.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', +b.dataset.s === R.speed));
    return { h: R.h, land: R.h >= LAND && R.h < GONE ? [(R.h - LAND) * 60, R.h >= LEAVE ? (R.h - LEAVE) * 60 : -1] : null, still: held || performance.now() - sought < 500 };
  };
  return R;
}
