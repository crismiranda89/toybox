// Atlas words (spec §7): everything a child hears or reads lives here, pt-PT + English, short lines.
// The owner can change any line; keep each kid line short enough to read aloud in one breath.
// Countries (Portugal, Spain; Mexico since #1215, for the family's places there). facts: capital, animal, food. landmarks: lon/lat of the place, and dx/dy = where
// its picture tile sits on screen, in px from the place (tiles are ≥ 220 px, so close places fan out with a thin line).
export const COUNTRIES = {
  pt: { name: { pt: 'Portugal', en: 'Portugal' },
    kid: { pt: 'Portugal fica à beira do mar, no cantinho da Europa.', en: 'Portugal sits by the sea, in the corner of Europe.' },
    facts: [
      { icon: 'capital', text: { pt: 'A capital é Lisboa.', en: 'The capital is Lisbon.' } },
      { icon: 'animal', text: { pt: 'Um animal: o lince-ibérico.', en: 'An animal: the Iberian lynx.' } },
      { icon: 'food', text: { pt: 'Uma comida: o pastel de nata!', en: 'A food: the custard tart, pastel de nata!' } },
    ],
    landmarks: [
      { id: 'belem', lon: -9.216, lat: 38.692, dx: -330, dy: 120, name: { pt: 'Torre de Belém', en: 'Belém Tower' },
        line: { pt: 'Uma torre dentro do rio, de onde partiam os barcos dos navegadores.', en: 'A tower in the river, where the explorers\' ships set sail.' } },
      { id: 'tram', lon: -9.136, lat: 38.712, dx: 300, dy: 170, name: { pt: 'Elétrico 28', en: 'Tram 28' },
        line: { pt: 'Um elétrico amarelo que sobe e desce as ruas de Lisboa.', en: 'A yellow tram that climbs up and down the streets of Lisbon.' } },
      { id: 'bridge', lon: -9.177, lat: 38.690, dx: 40, dy: 290, name: { pt: 'Ponte 25 de Abril', en: '25 April Bridge' },
        line: { pt: 'Uma ponte vermelha enorme por cima do rio Tejo.', en: 'A huge red bridge over the river Tagus.' } },
      { id: 'pena', lon: -9.390, lat: 38.788, dx: -330, dy: -140, name: { pt: 'Palácio da Pena, Sintra', en: 'Pena Palace, Sintra' },
        line: { pt: 'Um palácio colorido em cima de um monte, como num conto de fadas.', en: 'A colourful palace on a hill, like a fairy tale.' } },
      { id: 'porto', lon: -8.612, lat: 41.141, dx: -330, dy: -190, name: { pt: 'Ribeira do Porto', en: 'Porto riverside' },
        line: { pt: 'Casinhas coloridas junto ao rio Douro, com barcos rabelos.', en: 'Colourful little houses by the river Douro, with rabelo boats.' } },
    ] },
  es: { name: { pt: 'Espanha', en: 'Spain' },
    kid: { pt: 'Espanha é a nossa vizinha, mesmo ao lado de Portugal.', en: 'Spain is our neighbour, right next to Portugal.' },
    facts: [
      { icon: 'capital', text: { pt: 'A capital é Madrid.', en: 'The capital is Madrid.' } },
      { icon: 'animal', text: { pt: 'Um animal: a águia-imperial.', en: 'An animal: the Spanish imperial eagle.' } },
      { icon: 'food', text: { pt: 'Uma comida: a paella!', en: 'A food: paella!' } },
    ],
    landmarks: [
      { id: 'sagrada', lon: 2.174, lat: 41.404, dx: 0, dy: -40, name: { pt: 'Sagrada Família', en: 'Sagrada Família' },
        line: { pt: 'Uma igreja gigante em Barcelona que ainda está a ser construída.', en: 'A giant church in Barcelona that is still being built.' } },
      { id: 'alhambra', lon: -3.588, lat: 37.176, dx: 40, dy: 60, name: { pt: 'Alhambra', en: 'Alhambra' },
        line: { pt: 'Um palácio vermelho com jardins e fontes, em Granada.', en: 'A red palace with gardens and fountains, in Granada.' } },
      { id: 'palacio', lon: -3.714, lat: 40.418, dx: 0, dy: -60, name: { pt: 'Palácio Real de Madrid', en: 'Royal Palace of Madrid' },
        line: { pt: 'O palácio do rei, com mais de três mil salas!', en: 'The king\'s palace, with more than three thousand rooms!' } },
    ] },
  mx: { name: { pt: 'México', en: 'Mexico' },
    kid: { pt: 'O México fica do outro lado do mar, com praias quentes e pirâmides antigas.', en: 'Mexico is across the ocean, with warm beaches and ancient pyramids.' },
    facts: [
      { icon: 'capital', text: { pt: 'A capital é a Cidade do México.', en: 'The capital is Mexico City.' } },
      { icon: 'animal', text: { pt: 'Um animal: o jaguar.', en: 'An animal: the jaguar.' } },
      { icon: 'food', text: { pt: 'Uma comida: os tacos!', en: 'A food: tacos!' } },
    ],
    landmarks: [
      { id: 'chichen', lon: -88.569, lat: 20.683, dx: 0, dy: -60, name: { pt: 'Chichén Itzá', en: 'Chichén Itzá' },
        line: { pt: 'Uma pirâmide de pedra feita pelos Maias há mais de mil anos.', en: 'A stone pyramid built by the Maya more than a thousand years ago.' } },
    ] },
};

// Sun + 8 planets (spec §7): name, one kid line (read aloud), one grown-up "more" line.
export const BODIES = {
  sun: { name: { pt: 'Sol', en: 'Sun' },
    kid: { pt: 'O Sol é uma estrela enorme. Dá-nos luz e calor todos os dias!', en: 'The Sun is a huge star. It gives us light and warmth every day!' },
    more: { pt: 'Cabem lá dentro mais de um milhão de Terras. A sua luz demora 8 minutos a chegar até nós.', en: 'More than a million Earths would fit inside. Its light takes 8 minutes to reach us.' } },
  mercury: { name: { pt: 'Mercúrio', en: 'Mercury' },
    kid: { pt: 'Mercúrio é o mais pequenino e o mais perto do Sol.', en: 'Mercury is the smallest planet and the closest to the Sun.' },
    more: { pt: 'Dá uma volta ao Sol em só 88 dias.', en: 'It goes round the Sun in just 88 days.' } },
  venus: { name: { pt: 'Vénus', en: 'Venus' },
    kid: { pt: 'Vénus é o planeta mais quente, tapado por nuvens grossas.', en: 'Venus is the hottest planet, wrapped in thick clouds.' },
    more: { pt: 'Brilha tanto que às vezes a vemos ao fim da tarde: a «estrela» da tarde.', en: 'It shines so brightly we can see it at dusk: the "evening star".' } },
  earth: { name: { pt: 'Terra', en: 'Earth' },
    kid: { pt: 'A Terra é a nossa casa! Tem água, ar e muitos animais.', en: 'Earth is our home! It has water, air and lots of animals.' },
    more: { pt: 'É o único planeta onde sabemos que há vida. A Lua dá-lhe uma volta por mês.', en: 'The only planet where we know there is life. The Moon goes round it once a month.' } },
  mars: { name: { pt: 'Marte', en: 'Mars' },
    kid: { pt: 'Marte é o planeta vermelho, cheio de pó e de pedras.', en: 'Mars is the red planet, full of dust and rocks.' },
    more: { pt: 'Lá está o maior vulcão do Sistema Solar, o Monte Olimpo. Há robôs a explorá-lo.', en: 'It has the biggest volcano in the Solar System, Olympus Mons. Robots are exploring it.' } },
  jupiter: { name: { pt: 'Júpiter', en: 'Jupiter' },
    kid: { pt: 'Júpiter é o maior planeta: cabem lá dentro mais de mil Terras!', en: 'Jupiter is the biggest planet: more than a thousand Earths would fit inside!' },
    more: { pt: 'A Grande Mancha Vermelha é uma tempestade maior do que a Terra.', en: 'The Great Red Spot is a storm bigger than the Earth.' } },
  saturn: { name: { pt: 'Saturno', en: 'Saturn' },
    kid: { pt: 'Saturno tem anéis lindos, feitos de gelo e pedrinhas.', en: 'Saturn has beautiful rings made of ice and little rocks.' },
    more: { pt: 'É tão leve para o tamanho que flutuaria numa banheira gigante.', en: 'It is so light for its size that it would float in a giant bathtub.' } },
  uranus: { name: { pt: 'Úrano', en: 'Uranus' },
    kid: { pt: 'Úrano é azul-claro e anda deitado, a rebolar à volta do Sol.', en: 'Uranus is pale blue and rolls round the Sun on its side.' },
    more: { pt: 'É muito frio: uma volta ao Sol demora 84 anos.', en: 'It is very cold: one trip round the Sun takes 84 years.' } },
  neptune: { name: { pt: 'Neptuno', en: 'Neptune' },
    kid: { pt: 'Neptuno é azul-escuro e tem os ventos mais fortes de todos.', en: 'Neptune is deep blue and has the strongest winds of all.' },
    more: { pt: 'É o planeta mais longe. Para lá dele está Plutão, um planeta anão.', en: 'It is the farthest planet. Beyond it is Pluto, a dwarf planet.' } },
};
