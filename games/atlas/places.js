// The photos of the places (assets/places/): <id>-s.jpg for the map tile, <id>.jpg (1920) when it is opened,
// <id>-4k.jpg (3840) only on a screen that really has more than 1080p. Credits: CREDITS.md.
import { ctx } from './core.js';
import '../../shared/voice.js?v=2';   // recorded Portuguese voice: T.speak, T.hush, T.talking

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
  'eu-al': ['peter_h', 'CC0'],
  'eu-ad': ['fer55', 'CC BY-SA 2.0'],
  'eu-at': ['C.Stadler/Bwag', 'CC BY-SA 4.0'],
  'eu-by': ['Вадзім Новикаў', 'CC BY-SA 3.0'],
  'eu-be': ['Celuici', 'CC BY-SA 4.0'],
  'eu-ba': ['Ramirez', 'CC BY-SA 4.0'],
  'eu-bg': ['Raggatt2000', 'CC BY-SA 3.0'],
  'eu-hr': ['Zysko serhii', 'CC BY-SA 4.0'],
  'eu-cy': ['Diego Delso', 'CC BY-SA 4.0'],
  'eu-cz': ['Tilman2007', 'CC BY-SA 4.0'],
  'eu-dk': ['European Commission', 'CC BY 4.0'],
  'eu-ee': ['Jorge Franganillo', 'CC BY 2.0'],
  'eu-fi': ['HENKKA5', 'CC0'],
  'eu-fr': ['Yann Caradec', 'CC BY-SA 2.0'],
  'eu-de': ['AuHaidhausen', 'CC BY 4.0'],
  'eu-gr': ['Wilnel José Verdú Guerrero', 'CC BY-SA 4.0'],
  'eu-hu': ['Kilyann Le Hen', 'CC BY 4.0'],
  'eu-is': ['Robert Lukeman', 'CC0'],
  'eu-ie': ['Bjørn Christian Tørrissen', 'CC BY-SA 3.0'],
  'eu-it': ['FeaturedPics', 'CC BY-SA 4.0'],
  'eu-xk': ['ShkelzenRexha', 'CC BY-SA 3.0'],
  'eu-lv': ['Jorge Franganillo', 'CC BY 2.0'],
  'eu-li': ['A.Savin', 'FAL'],
  'eu-lt': ['BigHead', 'CC BY-SA 4.0'],
  'eu-lu': ['Jeff Croisé', 'CC BY-SA 4.0'],
  'eu-mt': ['Mandyy88', 'CC BY-SA 4.0'],
  'eu-md': ['Photobank MD', 'CC0'],
  'eu-mc': ['Tobi 87', 'CC BY-SA 3.0'],
  'eu-me': ['Marcin Konsek', 'CC BY-SA 4.0'],
  'eu-nl': ['Zairon', 'CC BY-SA 4.0'],
  'eu-mk': ['kallerna', 'CC BY-SA 4.0'],
  'eu-no': ['Andreas Trepte', 'CC BY-SA 2.5'],
  'eu-pl': ['Jorge Lascar', 'CC BY 2.0'],
  'eu-ro': ['Dobre Cezar', 'CC BY-SA 3.0 ro'],
  'eu-ru': ['Ninara', 'CC BY 2.0'],
  'eu-sm': ['Commonists', 'CC BY-SA 4.0'],
  'eu-rs': ['Ynhockey', 'CC BY-SA 4.0'],
  'eu-sk': ['Pudelek', 'CC BY-SA 3.0'],
  'eu-si': ['Canadianhockey91', 'CC BY-SA 3.0'],
  'eu-es': ['Diego Delso', 'CC BY-SA 4.0'],
  'eu-se': ['L.G.foto', 'CC BY-SA 4.0'],
  'eu-ch': ['Günter Seggebäing', 'CC BY-SA 3.0'],
  'eu-ua': ['Rbrechko', 'CC BY-SA 4.0'],
  'eu-gb': ['Fuzzypiggy', 'CC BY-SA 3.0'],
  'eu-va': ['Alvesgaspar', 'CC BY-SA 4.0'],
};
const NO4K = ['eu-lt'];   // the original is smaller
const BIG = innerWidth * (window.devicePixelRatio || 1) > 2000 ? '-4k' : '';

export const thumb = id => `<img alt="" src="${DIR}${id}-s.jpg">`;
// the small picture shows at once, blurred, until the big one is there
export const photo = id => `<img class="blur" alt="" src="${DIR}${id}-s.jpg"><img class="full" alt="" src="${DIR}${id}${NO4K.includes(id) ? '' : BIG}.jpg" onload="this.classList.add('on')">`;
export const credit = id => { const c = CREDIT[id], s = `${c[0]} · Wikimedia Commons · ${c[1]}`; return { pt: `Fotografia: ${s}`, en: `Photo: ${s}` }; };

// recorded pt-PT voice; English is read by the device's own voice
let player = null;
export function hush() { T.hush(); if (player) { player.pause(); player = null; } }
export function say(key, text) {
  hush();
  if (T.lang !== 'pt') return T.speak(text);
  player = T.clip(`audio/places/${key}.mp3?v=2`); player.play().catch(() => {});
}
