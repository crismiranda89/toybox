# Toybox — game studio for the living-room TV

Toybox is a small game studio for the living-room TV: one landing page with an icon per game.
Players: young children (pt-PT and English) using an LG TV Magic Remote (a pointer that moves like a mouse;
clicking is hard for little hands, so **nothing needs a click**: hover = choose, see shared/remote.js).

## Rules for every page
- Plain static HTML/JS/CSS, no build step, no CDN, no external requests (runs offline from GitHub Pages).
- 1920x1080 TV first. Targets at least 220 px. Big, friendly, colourful, high contrast. Few words; pictures and sound do the talking.
- Include `shared/remote.js` (relative path). Choosable things get `data-dwell`; react with `el.addEventListener('choose', …)`.
  Clicks, Enter and D-pad arrows also work through it. `document` gets a `back` event for the remote's Back button.
- Language: `Toybox.lang` ('pt' | 'en'), `Toybox.setLang()`, `Toybox.t({pt, en})`, `langchange` event. Default pt. Every page shows a PT/EN toggle (flags or "PT | EN").
- `Toybox.speak(text)` reads aloud; always show the text too. Portuguese is recorded (Duarte): `shared/voice.js` after `remote.js`, and every new Portuguese line goes in `tools/make-voice-audio.py`, then run it (a line with no recording warns in the console). English uses the device's voice. `Toybox.hush()` stops it, `Toybox.talking()` asks. `Toybox.beep()` for sfx.
- Every game has a big Home button (top-left) back to the landing page `../../index.html` (Wonder Lab games go back to `../../lab/index.html`).
- No losing, no timers that punish, no scary things. Celebrate (confetti, sounds) on success.
- Performance: the TV is a weak Mali-G52 GPU. Prefer DOM/SVG or a single 2D canvas; no full-screen blur/shadow filters animating every frame; keep it smooth.
- Add `<link rel="icon" href="data:,">` to avoid favicon 404s.
- No trademarked characters or logos (e.g. Paw Patrol): use our own generic art and names.

## Layout
- `index.html` — Toybox landing (all games)
- `lab/index.html` — Wonder Lab (learning games hub)
- `games/animal-cards/`, `games/letter-paint/`, `games/paint/` — Wonder Lab games
- `games/frog-bonk/` — Frog Bonk (hub game): bonk the frog in 9 holes, 10 hits in 45 s = backflip + dance; `?auto=1` bot, `?secs=` / `?goal=` for tests
- `games/archery/` — Bow & Arrow (hub game): 4 skill levels (aim, steady hand, moving target, wind), auto aim, camera follows the arrow; `?auto=1&level=N` bot
- `games/junta/` — Junta e Lê (hub game, pt-PT reading): syllable families (hear, then find), join syllables to read a word, pick the missing syllable. Over 110 words; each one comes up before any repeats. Pre-recorded voice in `audio/` made by `tools/make-junta-audio.py` from `content.json` (Jarvis /api/say voice); `listen.html` = grown-up page to hear and flag clips; `?auto=1` bot, `?mode=learn|join|miss[&letter=G]`
- `games/cozinha/` — Pequeno Chef (hub game, cooking): the child is the chef (no mascot); donut, pizza, salad or cupcake, each a few big steps (add ingredients, stir, roll, cut/pour/chop, oven, icing, sprinkles/toppings) done by moving the pointer or resting on big targets, then the child eats it bite by bite by pointing and a star is saved. All the drawing (kitchen, food, tools) is in `art.js`. Pre-recorded pt-PT voice in `audio/` made by `tools/make-cozinha-audio.py` from `lines.json`; English uses the TV voice; `?auto=1` bot, `?recipe=donut|pizza|salad|cupcake`
- `games/contas/` — Conta Comigo (hub game, early maths, pt-PT voice): Tomé the owl; Quantos? (dice/ten-frame quick images, subitizing), Tira! (take-away subtraction with balloons, frogs, strawberries, then the number sentence), Grupos! (equal groups on plates and egg-box arrays: repeated addition, then ×). 3 levels per mode, levels up after a clean round; wrong pick → Tomé counts with you. Voice in `audio/` made by `tools/make-contas-audio.py` from `lines.json`; `?auto=1` bot, `?mode=quantos|tira|grupos&lvl=0..2`
- `games/trilho/` — Turma do Trilho / Trail Pals (hub game, platform adventure): 4 heroes with different moves, 5 worlds x 4 levels (find the chicks / make the tree bloom / feed the monster; the 4th is harder and opens after the other three), 4 power-ups, no losing (a fall comes back in a bubble), 1 or 2 players. Pointer or touch steers (up = jump), arrows and WASD, gamepads; player 2 follows by itself when nobody plays it. Files: `levels.js` (level text), `physics.js` (moves + the bot), `art.js` (all drawing), `sound.js` (music, effects, voice), `game.js` (play), `screens.js` (menus). Voice clips `audio/*.mp3` from `lines.json` with `tools/make-trilho-audio.py`. Test one level with the bot: `?level=2-3&h=fox,bear&auto=1&speed=4`.
- `shared/remote.js` (pointer/dwell/keys/lang/speech), `shared/animals.js` (animal data, pt+en)
- External games (linked, live elsewhere): Star Blade https://crismiranda89.github.io/tv-drums/saber/ , Pulse Rail https://crismiranda89.github.io/tv-drums/pulserail/ ,
  Pulse Rail Kids https://crismiranda89.github.io/tv-drums/pulserail-kids/ , Drums https://crismiranda89.github.io/tv-drums/

## Testing
`node tools/shot.mjs <page> <out-prefix> [steps.json]` — headless Chrome at 1920x1080: replays pointer moves/glides,
waits, keys, takes screenshots, prints console errors and a rough fps. Look at the screenshots.
