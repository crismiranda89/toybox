// Shared animal list for Wonder Lab (Animal Cards, Letter Paint). pt = European Portuguese, en = English.
// emoji is the picture for now; a game may draw its own art instead, keyed by id.
window.ANIMALS = [
  { id: 'cow', emoji: '🐄', color: '#f4e6c8', pt: { name: 'Vaca', fact: 'A vaca dá-nos leite e diz «muuu».' }, en: { name: 'Cow', fact: 'A cow gives us milk and says "moo".' } },
  { id: 'dog', emoji: '🐶', color: '#f6d7a8', pt: { name: 'Cão', fact: 'O cão abana a cauda quando está contente.' }, en: { name: 'Dog', fact: 'A dog wags its tail when it is happy.' } },
  { id: 'cat', emoji: '🐱', color: '#ffe0b3', pt: { name: 'Gato', fact: 'O gato ronrona quando gosta de festinhas.' }, en: { name: 'Cat', fact: 'A cat purrs when it likes a cuddle.' } },
  { id: 'lion', emoji: '🦁', color: '#ffd27a', pt: { name: 'Leão', fact: 'O leão tem uma juba grande e ruge muito alto.' }, en: { name: 'Lion', fact: 'A lion has a big mane and roars very loudly.' } },
  { id: 'elephant', emoji: '🐘', color: '#cfd8e3', pt: { name: 'Elefante', fact: 'O elefante bebe água com a tromba.' }, en: { name: 'Elephant', fact: 'An elephant drinks water with its trunk.' } },
  { id: 'monkey', emoji: '🐵', color: '#e8c9a0', pt: { name: 'Macaco', fact: 'O macaco adora bananas e trepa às árvores.' }, en: { name: 'Monkey', fact: 'A monkey loves bananas and climbs trees.' } },
  { id: 'pig', emoji: '🐷', color: '#ffc8d6', pt: { name: 'Porco', fact: 'O porco gosta de brincar na lama.' }, en: { name: 'Pig', fact: 'A pig likes to play in the mud.' } },
  { id: 'horse', emoji: '🐴', color: '#e3c5a5', pt: { name: 'Cavalo', fact: 'O cavalo corre muito depressa.' }, en: { name: 'Horse', fact: 'A horse can run very fast.' } },
  { id: 'duck', emoji: '🦆', color: '#d6f0c2', pt: { name: 'Pato', fact: 'O pato nada no lago e diz «quá quá».' }, en: { name: 'Duck', fact: 'A duck swims in the pond and says "quack".' } },
  { id: 'frog', emoji: '🐸', color: '#c9f2b5', pt: { name: 'Sapo', fact: 'O sapo salta muito alto.' }, en: { name: 'Frog', fact: 'A frog can jump very high.' } },
  { id: 'fish', emoji: '🐟', color: '#bfe6ff', pt: { name: 'Peixe', fact: 'O peixe vive na água e respira pelas guelras.' }, en: { name: 'Fish', fact: 'A fish lives in water and breathes with gills.' } },
  { id: 'rabbit', emoji: '🐰', color: '#f3e8f7', pt: { name: 'Coelho', fact: 'O coelho tem orelhas compridas e come cenouras.' }, en: { name: 'Rabbit', fact: 'A rabbit has long ears and eats carrots.' } },
  { id: 'bear', emoji: '🐻', color: '#dcc1a6', pt: { name: 'Urso', fact: 'O urso dorme durante o inverno.' }, en: { name: 'Bear', fact: 'A bear sleeps through the winter.' } },
  { id: 'giraffe', emoji: '🦒', color: '#fbe3a6', pt: { name: 'Girafa', fact: 'A girafa tem o pescoço mais comprido de todos.' }, en: { name: 'Giraffe', fact: 'A giraffe has the longest neck of all.' } },
  { id: 'penguin', emoji: '🐧', color: '#d9ecf7', pt: { name: 'Pinguim', fact: 'O pinguim não voa, mas nada muito bem.' }, en: { name: 'Penguin', fact: 'A penguin cannot fly, but it swims very well.' } },
  { id: 'turtle', emoji: '🐢', color: '#cdeccf', pt: { name: 'Tartaruga', fact: 'A tartaruga anda devagar e leva a casa às costas.' }, en: { name: 'Turtle', fact: 'A turtle walks slowly and carries its house on its back.' } },
];

// ---- colour-emoji check + flat SVG fallback heads -------------------------------------------------
// Some TV browsers draw emoji as empty boxes or one-colour outlines. On load we draw one emoji to a tiny
// canvas and look for coloured pixels; if there are none (or the page has ?noemoji), body gets .no-emoji
// and games use animalPic(a), which returns a simple flat SVG head (viewBox 100) instead of a.emoji.
(function () {
  let ok = true;
  try {
    if (/[?&]noemoji\b/.test(location.search)) ok = false;
    else {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const x = c.getContext('2d'); x.textBaseline = 'top'; x.font = '28px sans-serif'; x.fillText('\u{1F436}', 0, 0);
      const d = x.getImageData(0, 0, 32, 32).data; ok = false;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100 && (Math.abs(d[i] - d[i + 1]) > 40 || Math.abs(d[i + 1] - d[i + 2]) > 40)) { ok = true; break; }
    }
  } catch (e) { ok = true; }
  window.HAS_COLOR_EMOJI = ok;
  const mark = () => document.body && document.body.classList.toggle('no-emoji', !ok);
  if (document.body) mark(); else document.addEventListener('DOMContentLoaded', mark);

  const E = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="5" fill="#2b2350"/><circle cx="${cx + 1.6}" cy="${cy - 1.8}" r="1.6" fill="#fff"/>`;
  const eyes = (y = 46, d = 13) => E(50 - d, y) + E(50 + d, y);
  const H = {
    cow: `<ellipse cx="18" cy="34" rx="12" ry="7" fill="#f4e6c8" stroke="#2b2350" stroke-width="3"/><ellipse cx="82" cy="34" rx="12" ry="7" fill="#f4e6c8" stroke="#2b2350" stroke-width="3"/><path d="M30 22 l-6 -12 M70 22 l6 -12" stroke="#c9a46a" stroke-width="6" stroke-linecap="round"/><ellipse cx="50" cy="50" rx="30" ry="32" fill="#fff" stroke="#2b2350" stroke-width="3"/><path d="M28 34 q10 -6 14 6 q-6 10 -16 2z" fill="#2b2350"/>${eyes(46, 12)}<ellipse cx="50" cy="70" rx="20" ry="13" fill="#ffb3c6" stroke="#2b2350" stroke-width="3"/><circle cx="43" cy="70" r="3" fill="#2b2350"/><circle cx="57" cy="70" r="3" fill="#2b2350"/>`,
    dog: `<ellipse cx="20" cy="46" rx="12" ry="24" fill="#8a5a2b" transform="rotate(14 20 46)"/><ellipse cx="80" cy="46" rx="12" ry="24" fill="#8a5a2b" transform="rotate(-14 80 46)"/><circle cx="50" cy="52" r="30" fill="#e0a868"/><ellipse cx="50" cy="68" rx="16" ry="12" fill="#fff3e0"/>${eyes(48, 12)}<ellipse cx="50" cy="62" rx="7" ry="5" fill="#2b2350"/><path d="M44 74 q6 5 12 0" stroke="#2b2350" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    cat: `<path d="M22 40 L24 12 L44 28z M78 40 L76 12 L56 28z" fill="#ffa64d" stroke="#2b2350" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="54" r="30" fill="#ffa64d" stroke="#2b2350" stroke-width="3"/>${eyes(50, 12)}<path d="M46 62 h8 l-4 5z" fill="#ff6f91"/><path d="M30 64 h-16 M30 70 h-14 M70 64 h16 M70 70 h14" stroke="#2b2350" stroke-width="2" stroke-linecap="round"/>`,
    lion: `<circle cx="50" cy="52" r="42" fill="#c8641e"/><circle cx="50" cy="54" r="28" fill="#ffc94d"/><circle cx="30" cy="30" r="7" fill="#ffc94d"/><circle cx="70" cy="30" r="7" fill="#ffc94d"/>${eyes(50, 11)}<path d="M44 62 h12 l-6 6z" fill="#8a4a1e"/><path d="M42 72 q8 6 16 0" stroke="#2b2350" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    elephant: `<ellipse cx="18" cy="48" rx="16" ry="24" fill="#9fb0c6"/><ellipse cx="82" cy="48" rx="16" ry="24" fill="#9fb0c6"/><circle cx="50" cy="44" r="28" fill="#b9c6d8"/>${eyes(40, 11)}<path d="M50 52 q-10 20 0 36 q8 4 10 -4 q-8 -10 -2 -32z" fill="#b9c6d8"/>`,
    monkey: `<circle cx="18" cy="50" r="12" fill="#8a5a2b"/><circle cx="82" cy="50" r="12" fill="#8a5a2b"/><circle cx="50" cy="50" r="32" fill="#8a5a2b"/><path d="M28 54 q0 -22 22 -14 q22 -8 22 14 q0 22 -22 22 q-22 0 -22 -22z" fill="#f2c89a"/>${eyes(48, 10)}<path d="M42 64 q8 6 16 0" stroke="#2b2350" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    pig: `<path d="M24 30 L26 12 L42 24z M76 30 L74 12 L58 24z" fill="#ff8fab"/><circle cx="50" cy="52" r="32" fill="#ffb3c6"/>${eyes(44, 13)}<ellipse cx="50" cy="64" rx="15" ry="11" fill="#ff8fab"/><ellipse cx="45" cy="64" rx="3" ry="4" fill="#b8456a"/><ellipse cx="55" cy="64" rx="3" ry="4" fill="#b8456a"/>`,
    horse: `<path d="M34 22 L36 6 L46 18z M66 22 L64 6 L54 18z" fill="#a0683a"/><path d="M38 14 q12 -8 24 0 l-4 14 h-16z" fill="#4a2c16"/><ellipse cx="50" cy="48" rx="22" ry="30" fill="#c08850"/><ellipse cx="50" cy="76" rx="18" ry="14" fill="#e3c5a5"/>${eyes(42, 11)}<circle cx="44" cy="78" r="3" fill="#2b2350"/><circle cx="56" cy="78" r="3" fill="#2b2350"/>`,
    duck: `<circle cx="50" cy="46" r="30" fill="#ffd23f"/>${eyes(40, 12)}<ellipse cx="50" cy="62" rx="20" ry="9" fill="#ff8a1f"/><path d="M32 62 h36" stroke="#d96a00" stroke-width="2"/>`,
    frog: `<circle cx="30" cy="30" r="14" fill="#5cc45c"/><circle cx="70" cy="30" r="14" fill="#5cc45c"/><ellipse cx="50" cy="58" rx="38" ry="28" fill="#5cc45c"/><circle cx="30" cy="30" r="8" fill="#fff"/><circle cx="70" cy="30" r="8" fill="#fff"/>${E(30, 30)}${E(70, 30)}<path d="M28 62 q22 18 44 0" stroke="#2b6a2b" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="26" cy="54" r="5" fill="#ff8fab88"/><circle cx="74" cy="54" r="5" fill="#ff8fab88"/>`,
    fish: `<path d="M74 50 L96 30 L96 70z" fill="#1fa4ff"/><ellipse cx="46" cy="50" rx="36" ry="26" fill="#4fc3ff"/><path d="M40 26 q10 -14 20 0" fill="#1fa4ff"/>${E(28, 44)}<path d="M50 34 q8 16 0 32 M60 36 q7 14 0 28" stroke="#1fa4ff" stroke-width="3" fill="none"/><path d="M14 56 q6 4 10 0" stroke="#2b2350" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    rabbit: `<ellipse cx="36" cy="22" rx="9" ry="22" fill="#f3e8f7"/><ellipse cx="64" cy="22" rx="9" ry="22" fill="#f3e8f7"/><ellipse cx="36" cy="22" rx="4" ry="15" fill="#ffb3c6"/><ellipse cx="64" cy="22" rx="4" ry="15" fill="#ffb3c6"/><circle cx="50" cy="60" r="28" fill="#f3e8f7"/>${eyes(56, 11)}<path d="M46 66 h8 l-4 5z" fill="#ff6f91"/><rect x="45" y="72" width="10" height="9" rx="2" fill="#fff" stroke="#2b2350" stroke-width="2"/>`,
    bear: `<circle cx="24" cy="26" r="13" fill="#8a5a2b"/><circle cx="76" cy="26" r="13" fill="#8a5a2b"/><circle cx="24" cy="26" r="6" fill="#d9a877"/><circle cx="76" cy="26" r="6" fill="#d9a877"/><circle cx="50" cy="54" r="32" fill="#a0683a"/><ellipse cx="50" cy="66" rx="15" ry="12" fill="#d9a877"/>${eyes(48, 12)}<ellipse cx="50" cy="62" rx="6" ry="4" fill="#2b2350"/>`,
    giraffe: `<path d="M38 22 v-12 M62 22 v-12" stroke="#c8902e" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="10" r="5" fill="#8a5a2b"/><circle cx="62" cy="10" r="5" fill="#8a5a2b"/><ellipse cx="22" cy="34" rx="10" ry="6" fill="#ffc94d"/><ellipse cx="78" cy="34" rx="10" ry="6" fill="#ffc94d"/><ellipse cx="50" cy="50" rx="26" ry="32" fill="#ffc94d"/><circle cx="34" cy="30" r="5" fill="#c8641e"/><circle cx="66" cy="62" r="6" fill="#c8641e"/><circle cx="64" cy="28" r="4" fill="#c8641e"/>${eyes(44, 11)}<ellipse cx="50" cy="72" rx="16" ry="10" fill="#f4dca0"/><circle cx="44" cy="72" r="2.5" fill="#2b2350"/><circle cx="56" cy="72" r="2.5" fill="#2b2350"/>`,
    penguin: `<ellipse cx="50" cy="52" rx="34" ry="38" fill="#2b2f45"/><path d="M50 30 q-26 0 -22 26 q4 24 22 24 q18 0 22 -24 q4 -26 -22 -26z" fill="#fff"/>${eyes(48, 10)}<path d="M42 58 h16 l-8 10z" fill="#ff9a1f"/>`,
    turtle: `<ellipse cx="50" cy="60" rx="38" ry="26" fill="#3fa34d"/><path d="M50 36 l12 10 v14 l-12 10 l-12 -10 v-14z" fill="#2e7d38"/><circle cx="50" cy="28" r="18" fill="#8fd18f"/>${eyes(26, 7)}<path d="M44 34 q6 4 12 0" stroke="#2b2350" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  };
  window.ANIMAL_SVG = H;
  // the picture to show for an animal: its emoji when colour emoji draw here, otherwise a flat SVG head
  window.animalPic = a => (ok || !H[a.id]) ? a.emoji : `<svg class="apic" viewBox="0 0 100 100" aria-hidden="true">${H[a.id]}</svg>`;
})();
