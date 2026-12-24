// The landing in Santa mode: the globe zooms in on Guimarães, clouds part, and Santa lands on the roof of a snowy toy house
// and drops presents down the chimney.
// Everything Santa does here is worked out from the time alone, so the review page (santa-review.js) can run it backwards.
import { makeHit, place } from './core.js';

const T = window.Toybox;
export const FLY = 2.4, DOWN = 6.4, STOP = 7.9, UP = 3.4;    // seconds: he comes into the picture, touches the roof, stands still; how long the take-off lasts
const OX = 900, OY = 250, W = 410, H = 205;                  // the zoom's centre, Santa's size
const TOUCH = [915, 238], REST = [838, 238], FEET = 88;      // where he touches the roof, where he stops, his middle to the runners
const CHIM = [611, 212], SACK = [962, 182], EAVE = 430;      // the chimney's mouth, his sack, the roof's edge
const DROPS = [STOP + .7, STOP + 2, STOP + 3.3], FALL = 1.3; // the first presents; after that one now and then
const cl = k => Math.max(0, Math.min(1, k)), ease = k => k * k * (3 - 2 * k);
const bez = (p, k) => [0, 1].map(i => (1 - k) ** 3 * p[0][i] + 3 * (1 - k) ** 2 * k * p[1][i] + 3 * (1 - k) * k * k * p[2][i] + k ** 3 * p[3][i]);
const mix = (keys, t) => { let a = keys[0]; for (const b of keys) { if (t < b[0]) return a[1] + (b[1] - a[1]) * ease((t - a[0]) / (b[0] - a[0] || 1)); a = b; } return a[1]; };
const TILT = [[FLY, -3], [DOWN - 1.3, -9], [DOWN - .35, 7], [DOWN, 6], [DOWN + .3, -3], [DOWN + .6, 1.5], [STOP, 0]];   // degrees: nose down, nose up, the runners touch, he settles

// where he is: t seconds since the landing began, up seconds since he left (-1 = still here)
function pose(t, up) {
  if (up >= 0) { const k = cl(up / (UP - .5)); return { p: bez([REST, [690, 238], [430, 90], [-420, -120]], k ** 1.7), s: 1, tilt: 13 * ease(cl(k * 3)) }; }
  if (t < DOWN) { const k = 1 - (1 - cl((t - FLY) / (DOWN - FLY))) ** 1.5; return { p: bez([[2260, 90], [1700, 60], [1260, 120], TOUCH], k), s: 1 - .22 * Math.sin(k * Math.PI), tilt: mix(TILT, t) }; }
  const k = cl((t - DOWN) / (STOP - DOWN)), hop = Math.abs(Math.sin(k * Math.PI * 2.5)) * 13 * (1 - k) ** 2;
  return { p: [TOUCH[0] + (REST[0] - TOUCH[0]) * (1 - (1 - k) ** 2.2), REST[1] - hop], s: 1, tilt: mix(TILT, t) };
}

// the picture lies under the hits (z-index 5), so Santa and the buttons stay on top
const css = document.createElement('style');
css.textContent = `
  .sh { position: absolute; inset: 0; z-index: 4; pointer-events: none; overflow: hidden; display: none; background: #0a1236; }
  .sh.on { display: block; } .sh div { position: absolute; } .sh .im { inset: 0; transform-origin: ${OX}px ${OY}px; will-change: transform; }
  .sh .im img { position: absolute; inset: 0; width: 1920px; height: 1080px; }
  .sh::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 210px; background: linear-gradient(transparent, rgba(6,10,34,.88)); }
  .sh .fl { top: -20px; border-radius: 50%; background: #fff; animation: shFall linear infinite; will-change: transform; }
  .sh .cl { width: 1500px; height: 1000px; margin: -500px 0 0 -750px; background: radial-gradient(closest-side, rgba(226,235,255,.95), rgba(200,214,246,.6) 55%, rgba(200,214,246,0)); will-change: transform; }
  .sh .im > div { left: 0; top: 0; opacity: 0; }
  .sh .sd { width: 400px; height: 46px; margin: -23px 0 0 -200px; border-radius: 50%; background: radial-gradient(closest-side, rgba(24,34,92,.85), rgba(24,34,92,.45) 60%, rgba(24,34,92,0)); }
  .sh .pf { width: 80px; height: 80px; margin: -40px; border-radius: 50%; background: radial-gradient(closest-side, #fff, rgba(255,255,255,.75) 50%, rgba(255,255,255,0)); }
  .sh .cp { width: 34px; height: 26px; margin: -13px -17px; border-radius: 50% 50% 46% 46%; background: #f2f6ff; box-shadow: inset -4px -5px 0 #c9d6f6; }
  .sh .pr { width: 58px; height: 58px; margin: -29px; } .sh .pr svg { width: 100%; height: 100%; }
  .sh .gl { width: 260px; height: 260px; margin: -130px; background: radial-gradient(closest-side, rgba(255,240,180,.95), rgba(255,200,80,.45) 45%, rgba(255,190,60,0)); }
  .hit.chimney { border-radius: 50%; } .hit.chimney i { position: absolute; inset: 22px; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,236,160,.0) 40%, rgba(255,226,130,.75) 78%, rgba(255,226,130,0)); opacity: .35; animation: shRing 2s ease-in-out infinite; }
  .hit.chimney.tb-hover i, .hit.chimney.tb-focus i { opacity: 1; animation: none; }
  .hit.santa.roof:not(.loop) .bob { animation: none; transform-origin: 62% 88%; } .hit.santa.ground .sk { display: none; } .hit.santa.ground.loop .bob { animation: saHop .5s ease-in-out 3; transform-origin: 50% 90%; }
  @keyframes shFall { to { transform: translate(-90px, 1130px); } }
  @keyframes shRing { 50% { transform: scale(1.12); opacity: .7; } }`;
document.head.appendChild(css);

export function makeHouse(stage, GIFT, chime) {
  const box = document.createElement('div'); box.className = 'sh'; const R = (a, b) => a + Math.random() * (b - a);
  box.innerHTML = `<div class="im"><img alt=""><div class="sd"></div>${'<div class="cp"></div>'.repeat(5)}${'<div class="pf"></div>'.repeat(14)}<div class="gl"></div>${`<div class="pr">${GIFT}</div>`.repeat(3)}</div>`
    + Array.from({ length: 34 }, () => { const s = R(5, 13), d = R(8, 16); return `<div class="fl" style="left:${R(0, 1990) | 0}px;width:${s | 0}px;height:${s | 0}px;opacity:${R(.5, .9).toFixed(2)};animation-duration:${d.toFixed(1)}s;animation-delay:-${R(0, d).toFixed(1)}s"></div>`; }).join('')
    + '<div class="cl"></div>'.repeat(4);
  stage.appendChild(box);
  const all = s => [...box.querySelectorAll(s)], im = box.querySelector('.im'), img = box.querySelector('img'), clouds = all('.cl'), gifts = all('.pr'), puffs = all('.pf'), clumps = all('.cp'), glow = box.querySelector('.gl'), shade = box.querySelector('.sd');
  let zoom = 1, last = -1, extra = [];      // extra: presents someone asked for (their start times)
  const at = (x, y) => [OX + (x - OX) * zoom, OY + (y - OY) * zoom];
  const put = (n, o, x = 0, y = 0, s = 1, r = 0) => { n.style.opacity = o.toFixed(3); if (o > 0) n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${s.toFixed(3)})`; };
  const chimney = makeHit({ cls: 'chimney', dwell: 900, html: '<i></i>', onChoose: () => { if (last >= STOP) extra = [...extra.filter(a => last - a < FALL + 1), last]; } });
  const dropsAt = t => [...DROPS, ...Array.from({ length: 3 }, (_, i) => DROPS[2] + 14 * (Math.floor(Math.max(0, t - DROPS[2]) / 14) + i))].filter((a, i, l) => l.indexOf(a) === i).concat(extra).filter(a => t >= a && t < a + FALL + 1);
  return {
    chimney, load() { if (!img.src) img.src = 'assets/santa-house.webp'; },
    // Moves the picture and Santa to this moment. Sounds come only when the time runs forward over them.
    frame(t, up, santa, onTouch, free) {
      const here = up < 0, show = here ? cl((t - 1.5) / .9) : 1 - cl((up - UP + 1) / 1), fwd = t > last && t - last < .5, over = a => fwd && last < a && t >= a;
      if (t < last) extra = [];
      box.classList.toggle('on', show > 0); box.style.opacity = show;
      zoom = here ? 1 + .2 * ease(cl((t - 1.5) / 5.5)) : 1.2 - .2 * ease(cl(up / UP)); im.style.transform = `scale(${zoom.toFixed(4)})`;
      const c = here ? cl((t - 1.5) / 2) : cl((UP - up) / 1.2); clouds.forEach((n, i) => {
        const a = i * Math.PI / 2 + .6, r = 200 + 1500 * c * c; n.style.opacity = 1 - c; n.style.display = c < 1 ? '' : 'none'; n.style.transform = `translate(${960 + r * Math.cos(a)}px,${540 + r * .7 * Math.sin(a)}px) scale(${.8 + c})`;
      });
      const { p, s, tilt } = pose(t, up), ground = here && t >= DOWN, still = here && t >= STOP, h = REST[1] - p[1];
      santa.classList.add('roof'); santa.classList.toggle('ground', ground); santa.classList.toggle('landed', still);
      santa.querySelector('.bob').style.transform = `translateY(${ground ? 0 : (Math.sin(t * 2.6) * 7 * cl((DOWN - t) / 2)).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
      // his shadow on the roof: small and faint while he is high, and none beyond the roof's ends
      put(shade, cl(1 - h / 190) * cl((p[0] - 640) / 130) * cl((1130 - p[0]) / 150) * .75, p[0] + 6, REST[1] + FEET, .55 + .45 * cl(1 - h / 190));
      // snow: it sprays up behind the runners while he slides, and some falls off the roof
      const from = here ? DOWN : t - up, back = here ? 1 : .5;
      puffs.forEach((n, i) => { const b = from + i * .085, k = (t - b) / .95; if (k <= 0 || k >= 1) return put(n, 0); const q = pose(b, here ? -1 : b - from).p; put(n, (1 - k) * .95, q[0] + (i % 3 - .2) * 62 + k * (60 + i % 4 * 32) * back, REST[1] + FEET - 4 - Math.sin(k * 2.4) * (26 + i % 5 * 15), .45 + k * 1.1); });
      clumps.forEach((n, i) => { const k = (t - DOWN - .25 - i * .13) / (.75 + i % 2 * .15); put(n, k <= 0 || k >= 1 ? 0 : 1, 700 + i * 71 + i % 2 * 24, EAVE + i % 3 * 5 + 250 * k * k, .8 + i % 3 * .25, k * 50); });
      // presents: out of the sack, up in an arc, down the chimney
      const now = here ? dropsAt(t) : []; let g = 0; gifts.forEach((n, i) => { const k = i < now.length ? (t - now[i]) / FALL : 1; if (k >= 1) return put(n, 0); const [x, y] = bez([SACK, [900, 55], [640, 55], [CHIM[0], CHIM[1] + 4]], k); put(n, 1, x, y, k > .9 ? .8 - (k - .9) * 5 : .75 + .5 * Math.sin(k * Math.PI), -k * 300); });
      for (const a of now) g = Math.max(g, Math.sin(cl((t - a - FALL + .12) / 1) * Math.PI)); put(glow, g, CHIM[0], CHIM[1], .5 + .6 * g);
      if (over(DOWN)) { T.beep(92, 170, 'sine', .22); onTouch(); }
      if (here && [...DROPS, ...extra].some(a => over(a + FALL - .1))) chime();
      last = t;
      const [x, y] = at(...p); place(santa, x, y, W * zoom * s, H * zoom * s, free && (here ? t > FLY : true));
      const q = at(CHIM[0], CHIM[1] - 10); place(chimney, q[0], q[1], 220, 220, still && free);
      return show >= 1;   // the picture covers the globe
    },
    hide(santa) { box.classList.remove('on'); last = -1; extra = []; santa.classList.remove('roof', 'ground', 'landed'); santa.querySelector('.bob').style.transform = ''; place(chimney, 0, 0, 220, 220, false); },
  };
}
