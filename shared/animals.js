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
