// Landmark pictures and fact icons: simple drawings made by us for Atlas (no photos, no third-party art). viewBox 300x200.
const sky = (a = '#1b2a55', b = '#0b1230') => `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="200" rx="24" fill="url(#sk)"/>`;
const svg = body => `<svg viewBox="0 0 300 200" aria-hidden="true">${body}</svg>`;

export const PICS = {
  chichen: svg(sky('#6cc0ff', '#d8f0ff') + `<rect y="160" width="300" height="40" fill="#7fb04a"/>
    <path d="M60 165 L90 145 L210 145 L240 165 Z M80 145 L105 125 L195 125 L220 145 Z M100 125 L118 105 L182 105 L200 125 Z M114 105 L130 88 L170 88 L186 105 Z" fill="#d9c49a" stroke="#b49e74" stroke-width="2"/>
    <rect x="135" y="66" width="30" height="22" fill="#cdb88c" stroke="#b49e74" stroke-width="2"/><path d="M142 88 v77 h16 v-77z" fill="#c2ab7e"/>
    <circle cx="245" cy="45" r="16" fill="#ffe14d"/>`),
  belem: svg(sky('#5aa9e6', '#bfe3ff') + `<rect y="150" width="300" height="50" fill="#2f7dc4"/><path d="M0 160 q25 -6 50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="#bfe3ff" stroke-width="4" fill="none"/>
    <rect x="70" y="105" width="160" height="50" fill="#efe3c4"/><rect x="120" y="40" width="60" height="70" fill="#f5ead0"/>
    <g fill="#efe3c4"><rect x="70" y="95" width="12" height="12"/><rect x="94" y="95" width="12" height="12"/><rect x="194" y="95" width="12" height="12"/><rect x="218" y="95" width="12" height="12"/>
    <rect x="118" y="30" width="10" height="12"/><rect x="136" y="30" width="10" height="12"/><rect x="154" y="30" width="10" height="12"/><rect x="172" y="30" width="10" height="12"/></g>
    <path d="M140 75 q10 -14 20 0 v18 h-20z M90 120 q8 -10 16 0 v16 h-16z M194 120 q8 -10 16 0 v16 h-16z" fill="#7a6a4a"/>
    <circle cx="60" cy="40" r="16" fill="#ffe14d"/>`),
  tram: svg(sky('#7cc4ff', '#e6f4ff') + `<path d="M0 170 L300 120 V200 H0z" fill="#9b8f86"/><path d="M0 178 L300 128" stroke="#555" stroke-width="4"/>
    <path d="M30 40 L280 10" stroke="#333" stroke-width="3"/><path d="M150 26 L150 52" stroke="#333" stroke-width="4"/>
    <g transform="rotate(-11 150 110)"><rect x="70" y="55" width="160" height="90" rx="16" fill="#ffd21f"/><rect x="70" y="118" width="160" height="27" rx="6" fill="#f7f3e3"/>
    <g fill="#bfe3ff" stroke="#7a5a00" stroke-width="3"><rect x="84" y="70" width="28" height="34" rx="5"/><rect x="120" y="70" width="28" height="34" rx="5"/><rect x="156" y="70" width="28" height="34" rx="5"/><rect x="192" y="70" width="26" height="34" rx="5"/></g>
    <text x="150" y="138" font-size="22" font-weight="900" text-anchor="middle" fill="#7a5a00" font-family="sans-serif">28</text>
    <circle cx="105" cy="150" r="10" fill="#333"/><circle cx="195" cy="150" r="10" fill="#333"/></g>`),
  bridge: svg(sky('#ffb36b', '#ffe3c4') + `<rect y="140" width="300" height="60" fill="#2f6fb5"/>
    <g stroke="#d7322a" stroke-width="9" fill="none"><path d="M90 30 V150 M210 30 V150"/><path d="M0 95 Q90 30 90 30 Q150 110 210 30 Q300 95 300 95" stroke-width="5"/></g>
    <rect x="0" y="105" width="300" height="10" fill="#b42a23"/><g stroke="#d7322a" stroke-width="2">${Array.from({ length: 14 }, (_, i) => `<path d="M${10 + i * 20} 105 V${60 + Math.abs(150 - (10 + i * 20)) * 0.25}"/>`).join('')}</g>
    <rect x="82" y="40" width="16" height="6" fill="#d7322a"/><rect x="202" y="40" width="16" height="6" fill="#d7322a"/>`),
  pena: svg(sky('#8fd0ff', '#dff2ff') + `<path d="M0 200 V150 Q80 80 160 110 Q240 70 300 130 V200z" fill="#3d8c3a"/>
    <rect x="80" y="80" width="70" height="50" fill="#e8413c"/><rect x="150" y="70" width="80" height="60" fill="#ffd23f"/>
    <rect x="200" y="40" width="30" height="40" fill="#ffd23f"/><path d="M196 40 q19 -26 38 0z" fill="#c9cfdc"/>
    <rect x="95" y="55" width="26" height="30" fill="#e8413c"/><path d="M92 55 q16 -20 32 0z" fill="#8a6fd8"/>
    <g fill="#5a3a20"><rect x="165" y="90" width="12" height="18" rx="6"/><rect x="190" y="90" width="12" height="18" rx="6"/><rect x="100" y="98" width="12" height="18" rx="6"/></g>`),
  porto: svg(sky('#7cc4ff', '#dff2ff') + `<rect y="145" width="300" height="55" fill="#2d6a8f"/>
    ${['#ff6f61', '#ffd23f', '#6fc3ff', '#9be07a', '#ff9f43', '#f78fb3'].map((c, i) => `<rect x="${20 + i * 44}" y="${70 + (i % 2) * 14}" width="40" height="${75 - (i % 2) * 14}" fill="${c}"/><path d="M${18 + i * 44} ${70 + (i % 2) * 14} l22 -16 l22 16z" fill="#b8562f"/><rect x="${32 + i * 44}" y="${95 + (i % 2) * 6}" width="14" height="18" fill="#fff8"/>`).join('')}
    <path d="M90 160 q60 22 120 0 l-10 14 h-100z" fill="#7a4a21"/><rect x="146" y="118" width="6" height="44" fill="#5a3a20"/><path d="M152 120 h36 v30 h-36z" fill="#f3efe0"/>`),
  sagrada: svg(sky('#9ad3ff', '#e9f6ff') + `<rect y="160" width="300" height="40" fill="#c9b48a"/>
    ${[[70, 70], [105, 35], [140, 15], [175, 15], [210, 35], [245, 70]].map(([x, y]) => `<path d="M${x - 14} 160 V${y + 30} Q${x} ${y - 10} ${x + 14} ${y + 30} V160z" fill="#d8c49a" stroke="#a88a5a" stroke-width="3"/><circle cx="${x}" cy="${y + 6}" r="5" fill="#e8413c"/>`).join('')}
    <rect x="90" y="120" width="140" height="40" fill="#cdb88c"/><path d="M140 160 v-24 q17 -16 34 0 v24z" fill="#7a6a4a"/>`),
  alhambra: svg(sky('#ffcf8a', '#fff0d6') + `<path d="M0 200 V150 Q150 110 300 150 V200z" fill="#4f8f3a"/>
    <rect x="40" y="100" width="220" height="55" fill="#c9653a"/><rect x="60" y="70" width="40" height="85" fill="#b8562f"/><rect x="190" y="60" width="45" height="95" fill="#b8562f"/>
    <g fill="#b8562f">${Array.from({ length: 11 }, (_, i) => `<rect x="${40 + i * 20}" y="92" width="10" height="10"/>`).join('')}</g>
    <g fill="#6a2f17"><path d="M120 155 v-22 q10 -12 20 0 v22z"/><path d="M150 155 v-22 q10 -12 20 0 v22z"/><path d="M205 110 q7 -10 14 0 v14 h-14z"/></g>
    <path d="M20 150 q4 -40 8 0 M270 150 q4 -46 8 0" stroke="#2f6a2a" stroke-width="10" stroke-linecap="round"/>`),
  palacio: svg(sky('#8fd0ff', '#e6f4ff') + `<rect y="160" width="300" height="40" fill="#cfc8b8"/>
    <rect x="30" y="70" width="240" height="90" fill="#f4f0e6" stroke="#c9c1ad" stroke-width="3"/><rect x="30" y="62" width="240" height="12" fill="#e6dfcc"/>
    <g fill="#c9c1ad">${Array.from({ length: 9 }, (_, i) => `<rect x="${46 + i * 26}" y="80" width="8" height="78"/>`).join('')}</g>
    <g fill="#5a7fb5">${Array.from({ length: 8 }, (_, i) => `<rect x="${56 + i * 26}" y="88" width="12" height="20" rx="3"/><rect x="${56 + i * 26}" y="122" width="12" height="20" rx="3"/>`).join('')}</g>
    <path d="M120 62 L150 40 L180 62z" fill="#e6dfcc"/><rect x="146" y="22" width="3" height="20" fill="#555"/><path d="M149 22 h18 v12 h-18z" fill="#c60b1e"/><rect x="149" y="26" width="18" height="4" fill="#ffc400"/>`),
};

export const ICONS = {
  capital: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#ffe14d"/><path d="M32 12 l6 13 14 2 -10 10 3 14 -13 -7 -13 7 3 -14 -10 -10 14 -2z" fill="#e8413c"/></svg>`,
  animal: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#9be07a"/><g fill="#2b5a1a"><ellipse cx="32" cy="40" rx="12" ry="10"/><circle cx="19" cy="26" r="6"/><circle cx="28" cy="19" r="6"/><circle cx="37" cy="19" r="6"/><circle cx="45" cy="26" r="6"/></g></svg>`,
  food: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#ffb36b"/><path d="M20 14 v16 q0 6 5 6 v16 M17 14 v12 M23 14 v12 M42 14 q-8 8 -4 22 h4 v16" stroke="#6a2f17" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
};
// each picture gets its own gradient id (several pictures can be on the page at once)
for (const k in PICS) PICS[k] = PICS[k].replace('id="sk"', `id="sk-${k}"`).replace('url(#sk)', `url(#sk-${k})`);
