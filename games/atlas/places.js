// The photos of the places (assets/places/): <id>-s.jpg for the map tile, <id>.jpg (1920) when it is opened,
// <id>-4k.jpg (3840) only on a screen that really has more than 1080p. Credits: CREDITS.md.
import { ctx } from './core.js';

const T = ctx.T, DIR = 'assets/places/';
const CREDIT = {   // author, licence
  belem: ['Diego Delso', 'CC BY-SA 3.0'],
  tram: ['Chabe01', 'CC BY 4.0'],
  bridge: ['Jakub Hałun', 'CC BY 4.0'],
  pena: ['Jakub Hałun', 'CC BY 4.0'],
  porto: ['Diego Delso', 'CC BY-SA 3.0'],
  guimaraes: ['Krzysztof Golik', 'CC BY-SA 4.0'],
  fuji: ['Ximonic (Simo Räsänen)', 'CC BY-SA 4.0'],
  train: ['MaedaAkihiko', 'CC BY-SA 4.0'],
  torii: ['Basile Morin', 'CC BY-SA 4.0'],
  bamboo: ['Basile Morin', 'CC BY-SA 4.0'],
  himeji: ['Nikos Kitsakis', 'CC BY-SA 4.0'],
  tokyo: ['David Kernan', 'CC BY 4.0'],
  chichen: ['Daniel Schwen', 'CC BY-SA 4.0'],
  guanajuato: ['Yamen', 'CC BY-SA 4.0'],
  teotihuacan: ['Daniel Case', 'CC BY-SA 3.0'],
  bellasartes: ['Diego Delso', 'CC BY-SA 3.0'],
};
const BIG = innerWidth * (window.devicePixelRatio || 1) > 2000 ? '-4k' : '';

export const thumb = id => `<img alt="" src="${DIR}${id}-s.jpg">`;
// the small picture shows at once, blurred, until the big one is there
export const photo = id => `<img class="blur" alt="" src="${DIR}${id}-s.jpg"><img class="full" alt="" src="${DIR}${id}${BIG}.jpg" onload="this.classList.add('on')">`;
export const credit = id => { const c = CREDIT[id], s = `${c[0]} · Wikimedia Commons · ${c[1]}`; return { pt: `Fotografia: ${s}`, en: `Photo: ${s}` }; };

// recorded pt-PT voice; English is read by the device's own voice
let player = null;
export function hush() { if (player) { player.pause(); player = null; } }
export function say(key, text) {
  hush();
  if (T.lang !== 'pt') return T.speak(text);
  const p = player = new Audio(`audio/places/${key}.mp3`);
  p.play().catch(() => { if (player === p) T.speak(text); });
}
