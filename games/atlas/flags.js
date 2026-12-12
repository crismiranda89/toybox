// Official-proportion crisp SVG flags (3:2 viewBox).
export const FLAGS = {
  // Mexico: green, white and red, with a simple drawing of the eagle on the cactus (ours)
  mx: `<svg viewBox="0 0 300 200" aria-hidden="true">
    <rect width="100" height="200" fill="#006847"/><rect x="100" width="100" height="200" fill="#fff"/><rect x="200" width="100" height="200" fill="#ce1126"/>
    <g transform="translate(150 104)">
      <path d="M-30 18 q30 26 60 0" fill="none" stroke="#3c8a3a" stroke-width="5" stroke-linecap="round"/>
      <path d="M-8 24 v-16 h16 v16" fill="#3c8a3a"/>
      <path d="M-22 -2 q4 -24 22 -26 q18 2 22 26 q-12 -8 -22 -6 q-10 -2 -22 6z" fill="#8a5a2b"/>
      <circle cx="9" cy="-22" r="6" fill="#6b4220"/><path d="M14 -22 l8 3 l-8 2z" fill="#e0a31f"/>
      <path d="M-4 6 q10 10 24 2" fill="none" stroke="#3a6f2a" stroke-width="3"/>
    </g></svg>`,
  pt: `<svg viewBox="0 0 300 200" aria-hidden="true">
    <rect width="120" height="200" fill="#006600"/>
    <rect x="120" width="180" height="200" fill="#ff0000"/>
    <g transform="translate(120 100)">
      <!-- Golden Armillary Sphere -->
      <circle r="46" fill="none" stroke="#ffdd00" stroke-width="5.5"/>
      <ellipse rx="26" ry="46" fill="none" stroke="#ffdd00" stroke-width="3.5"/>
      <line x1="-46" y1="0" x2="46" y2="0" stroke="#ffdd00" stroke-width="4"/>
      <line x1="-38" y1="-22" x2="38" y2="-22" stroke="#ffdd00" stroke-width="2.5"/>
      <line x1="-38" y1="22" x2="38" y2="22" stroke="#ffdd00" stroke-width="2.5"/>
      <line x1="-34" y1="-31" x2="34" y2="31" stroke="#ffdd00" stroke-width="4.5"/>
      <line x1="0" y1="-46" x2="0" y2="46" stroke="#ffdd00" stroke-width="3.5"/>
      <!-- Red outer shield with 7 golden castles -->
      <path d="M-24 -28 h48 v38 q0 22 -24 28 q-24 -6 -24 -28 z" fill="#ff0000" stroke="#111" stroke-width="1"/>
      <g fill="#ffdd00">
        <rect x="-21" y="-25" width="7" height="7" rx="1"/>
        <rect x="-3.5" y="-25" width="7" height="7" rx="1"/>
        <rect x="14" y="-25" width="7" height="7" rx="1"/>
        <rect x="-21" y="-4" width="7" height="7" rx="1"/>
        <rect x="14" y="-4" width="7" height="7" rx="1"/>
        <rect x="-15" y="15" width="7" height="7" rx="1"/>
        <rect x="8" y="15" width="7" height="7" rx="1"/>
      </g>
      <!-- White inner shield with 5 blue quinas -->
      <path d="M-13 -16 h26 v22 q0 13 -13 17 q-13 -4 -13 -17 z" fill="#ffffff"/>
      <g fill="#003399">
        <path d="M-3 -13 h6 v5 q0 3 -3 4 q-3 -1 -3 -4 z"/>
        <path d="M-3 -2 h6 v5 q0 3 -3 4 q-3 -1 -3 -4 z"/>
        <path d="M-3 9 h6 v5 q0 3 -3 4 q-3 -1 -3 -4 z"/>
        <path d="M-11 -2 h6 v5 q0 3 -3 4 q-3 -1 -3 -4 z"/>
        <path d="M5 -2 h6 v5 q0 3 -3 4 q-3 -1 -3 -4 z"/>
      </g>
      <!-- Tiny white bezants inside the quinas -->
      <g fill="#ffffff">
        <circle cx="0" cy="-9" r="1.1"/><circle cx="0" cy="2" r="1.1"/><circle cx="0" cy="13" r="1.1"/>
        <circle cx="-8" cy="2" r="1.1"/><circle cx="8" cy="2" r="1.1"/>
      </g>
    </g>
  </svg>`,
  es: `<svg viewBox="0 0 300 200" aria-hidden="true">
    <rect width="300" height="200" fill="#aa151b"/>
    <rect y="50" width="300" height="100" fill="#f1bf00"/>
    <g transform="translate(92 100)">
      <!-- Royal Crown -->
      <path d="M-17 -32 q17 -14 34 0 l-4 9 h-26 z" fill="#aa151b" stroke="#c89618" stroke-width="2.5"/>
      <rect x="-15" y="-25" width="30" height="5" rx="2" fill="#f1bf00" stroke="#a67c10" stroke-width="1.2"/>
      <circle cx="0" cy="-40" r="3" fill="#f1bf00"/>
      <!-- Pillars of Hercules -->
      <rect x="-33" y="-22" width="7" height="44" rx="1.5" fill="#e6e6e6" stroke="#888" stroke-width="1"/>
      <rect x="26" y="-22" width="7" height="44" rx="1.5" fill="#e6e6e6" stroke="#888" stroke-width="1"/>
      <rect x="-35" y="20" width="11" height="5" fill="#c89618"/>
      <rect x="24" y="20" width="11" height="5" fill="#c89618"/>
      <path d="M-36 4 q6 -6 13 0" fill="none" stroke="#aa151b" stroke-width="3.5"/>
      <path d="M23 4 q6 -6 13 0" fill="none" stroke="#aa151b" stroke-width="3.5"/>
      <!-- Quartered Shield -->
      <path d="M-20 -19 h40 v28 q0 16 -20 20 q-20 -4 -20 -20 z" fill="#ffffff" stroke="#a67c10" stroke-width="2"/>
      <rect x="-19" y="-18" width="19" height="19" fill="#aa151b"/>
      <rect x="0" y="-18" width="19" height="19" fill="#f6f6f6"/>
      <rect x="-19" y="1" width="19" height="18" fill="#f1bf00"/>
      <path d="M0 1 h19 v8 q0 11 -19 17 z" fill="#aa151b"/>
      <!-- Golden castle (top-left) & red stripes (bottom-left) -->
      <rect x="-13" y="-13" width="7" height="9" fill="#f1bf00"/>
      <rect x="-15" y="1" width="3" height="17" fill="#aa151b"/>
      <rect x="-9" y="1" width="3" height="18" fill="#aa151b"/>
      <!-- Blue Bourbon inescutcheon -->
      <ellipse cx="0" cy="1" rx="5.5" ry="7" fill="#0038a8" stroke="#aa151b" stroke-width="1.2"/>
      <circle cx="0" cy="1" r="1.5" fill="#f1bf00"/>
    </g>
  </svg>`,
};
