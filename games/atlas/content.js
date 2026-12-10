// Atlas words (spec §7): everything a child hears or reads lives here, pt-PT + English, short lines.
// The owner can change any line; keep each kid line short enough to read aloud in one breath.
export const COUNTRIES = {
  pt: { name: { pt: 'Portugal', en: 'Portugal' } },
  es: { name: { pt: 'Espanha', en: 'Spain' } },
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
