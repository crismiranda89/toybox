// Atlas v3 — Interactive Dinosaur Explorer level (dissolves seamlessly from Blender d059.webp):
// Hover/dwell on the Triceratops, Brachiosaurus, T-Rex, Pterosaurs, Chicxulub Meteor, or Volcano
// to hear kid-friendly bilingual PT/EN facts; scroll back up to rewind into space!
import { ctx, register, makeHit, place, Card } from './core.js';

const T = ctx.T;

const ICON = {
  size: '<svg viewBox="0 0 48 48"><path d="M8 36V12M8 24H40M40 36V12" stroke="#ffe14d" stroke-width="4" stroke-linecap="round"/></svg>',
  food: '<svg viewBox="0 0 48 48"><path d="M12 36C12 18 26 10 38 10C38 24 30 36 12 36Z" fill="none" stroke="#7fe38b" stroke-width="4" stroke-linejoin="round"/><path d="M12 36L28 20" stroke="#7fe38b" stroke-width="3.5" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 48 48"><path d="M24 6l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1z" fill="none" stroke="#ffb84d" stroke-width="3.5" stroke-linejoin="round"/></svg>',
  fire: '<svg viewBox="0 0 48 48"><path d="M24 6c6 9 12 14 12 22a12 12 0 1 1-24 0c0-6 4-11 7-15 0 4 2 6 4 6 1-5 1-9 1-13z" fill="none" stroke="#ff7a33" stroke-width="3.5" stroke-linejoin="round"/></svg>',
};

const SPOTS = [
  {
    id: 'triceratops',
    x: 430, y: 670, side: 'right',
    name: { pt: 'Triceratops', en: 'Triceratops' },
    kid: {
      pt: 'Um gigante gentil com três cornos e um escudo enorme na cabeça!',
      en: 'A gentle giant with three horns and a giant shield on its head!',
    },
    facts: [
      { icon: ICON.size, text: { pt: 'Do tamanho de um autocarro pequeno (9 metros)', en: 'As long as a small bus (9 meters)' } },
      { icon: ICON.food, text: { pt: 'Comia fetos e palmeiras pré-históricas', en: 'Ate prehistoric ferns and palm leaves' } },
      { icon: ICON.star, text: { pt: 'Os três cornos protegiam-no do T-Rex', en: 'Its three horns protected it from T-Rex' } },
    ],
    more: { pt: 'Viveu há 66 milhões de anos, no final do período Cretácico.', en: 'Lived 66 million years ago at the end of the Cretaceous period.' },
  },
  {
    id: 'brachiosaurus',
    x: 865, y: 500, side: 'right',
    name: { pt: 'Braquiossauro', en: 'Brachiosaurus' },
    kid: {
      pt: 'Um dinossauro de pescoço comprido que chegava ao topo das árvores mais altas!',
      en: 'A long-necked giant that could reach the tops of the tallest trees!',
    },
    facts: [
      { icon: ICON.size, text: { pt: 'Tão alto como um prédio de 4 andares (13 metros)', en: 'As tall as a 4-story building (13 meters)' } },
      { icon: ICON.food, text: { pt: 'Comia centenas de quilos de folhas por dia', en: 'Ate hundreds of kilos of leaves every day' } },
      { icon: ICON.star, text: { pt: 'As patas da frente eram mais compridas que as de trás', en: 'Its front legs were longer than its back legs' } },
    ],
    more: { pt: 'O seu coração enorme bombeava sangue até ao topo do pescoço.', en: 'Its giant heart pumped blood all the way up its towering neck.' },
  },
  {
    id: 'trex',
    x: 1320, y: 470, side: 'left',
    name: { pt: 'Tiranossauro Rex', en: 'Tyrannosaurus Rex' },
    kid: {
      pt: 'O rei dos dinossauros, com uma dentada mais forte que qualquer animal de hoje!',
      en: 'The king of the dinosaurs, with a bite stronger than any animal alive today!',
    },
    facts: [
      { icon: ICON.size, text: { pt: '12 metros de comprimento e dentes do tamanho de bananas', en: '12 meters long with teeth the size of bananas' } },
      { icon: ICON.star, text: { pt: 'Tinha um olfato incrível e olhos muito apurados', en: 'Had an amazing sense of smell and sharp eyesight' } },
      { icon: ICON.star, text: { pt: 'A cauda gigante ajudava-o a equilibrar-se ao correr', en: 'Its massive tail kept it balanced while running' } },
    ],
    more: { pt: 'O nome significa «lagarto tirano rei».', en: 'Its name means "tyrant lizard king".' },
  },
  {
    id: 'pterosaur',
    x: 425, y: 245, side: 'right',
    name: { pt: 'Pterossauro', en: 'Pterosaur' },
    kid: {
      pt: 'Um réptil voador que planava sobre os rios e vulcões do Cretácico!',
      en: 'A flying reptile that soared high over Cretaceous rivers and volcanoes!',
    },
    facts: [
      { icon: ICON.size, text: { pt: 'Asas largas que podiam ultrapassar 6 metros', en: 'Wide wings that could span more than 6 meters' } },
      { icon: ICON.star, text: { pt: 'Tinha ossos ocos e leves para voar longe', en: 'Had hollow, lightweight bones for soaring far' } },
      { icon: ICON.food, text: { pt: 'Mergulhava perto dos rios para apanhar peixes', en: 'Swooped over rivers to catch fish' } },
    ],
    more: { pt: 'Não era um dinossauro nem uma ave, mas um primo voador dos dinossauros.', en: 'Neither a dinosaur nor a bird, but a flying cousin of dinosaurs.' },
  },
  {
    id: 'meteor',
    x: 785, y: 215, side: 'right',
    name: { pt: 'Meteoro de Chicxulub', en: 'Chicxulub Meteor' },
    kid: {
      pt: 'Uma rocha espacial gigante que atravessou o céu e mudou a história da Terra!',
      en: 'A giant space rock that blazed across the sky and changed Earth forever!',
    },
    facts: [
      { icon: ICON.size, text: { pt: 'Tinha cerca de 10 quilómetros de largura', en: 'About 10 kilometers wide — bigger than Mount Everest' } },
      { icon: ICON.fire, text: { pt: 'Caiu há 66 milhões de anos perto do México', en: 'Struck 66 million years ago near Mexico' } },
      { icon: ICON.star, text: { pt: 'Depois da poeira assentar, os mamíferos cresceram', en: 'After the dust cleared, mammals grew and thrived' } },
    ],
    more: { pt: 'As aves de hoje são descendentes diretas dos pequenos dinossauros que sobreviveram!', en: 'Today’s birds are direct descendants of the small dinosaurs that survived!' },
  },
  {
    id: 'volcano',
    x: 1620, y: 380, side: 'left',
    name: { pt: 'Vulcão do Cretácico', en: 'Cretaceous Volcano' },
    kid: {
      pt: 'A Terra dos dinossauros era quente, húmida e cheia de vulcões ativos!',
      en: 'The world of the dinosaurs was warm, lush, and full of active volcanoes!',
    },
    facts: [
      { icon: ICON.fire, text: { pt: 'Lançava lava incandescente e nuvens de cinza', en: 'Erupted glowing lava and towering ash clouds' } },
      { icon: ICON.star, text: { pt: 'O clima era tropical — quase não havia gelo nos polos', en: 'Earth was warm and tropical with almost no polar ice' } },
      { icon: ICON.food, text: { pt: 'O solo vulcânico fazia crescer florestas gigantes', en: 'Volcanic soil helped giant prehistoric forests grow' } },
    ],
    more: { pt: 'Grandes erupções moldaram continentes inteiros na era dos dinossauros.', en: 'Massive eruptions shaped entire continents during the age of dinosaurs.' },
  },
];

function makeDino() {
  const hits = SPOTS.map(s => {
    const el = makeHit({
      cls: 'dino',
      dwell: 1100,
      html: `<div class="dino-ring"></div><div class="dino-tag"></div>`,
      onChoose: () => {
        T.beep(660, 80);
        Card.show({
          title: s.name,
          kid: s.kid,
          facts: s.facts,
          more: s.more,
          side: s.side,
        });
      },
    });
    place(el, s.x, s.y, 180, 140, true);
    return { s, el };
  });

  function updateLabels() {
    for (const { s, el } of hits) {
      el.querySelector('.dino-tag').textContent = T.t(s.name);
    }
  }
  updateLabels();
  document.addEventListener('langchange', updateLabels);

  let upAcc = 0;

  return {
    scene: null,
    camera: null,
    scroll(dy) {
      if (dy < 0) {
        upAcc += Math.abs(dy);
        if (upAcc >= 80) { upAcc = 0; return 'out'; }
      } else {
        upAcc = 0;
      }
      return null;
    },
    wheel(dir) {
      return dir < 0 ? 'out' : null;
    },
    key(e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') return 'out';
    },
    update() { return false; },
    dispose() {
      document.removeEventListener('langchange', updateLabels);
    },
  };
}

register('dino', makeDino);
