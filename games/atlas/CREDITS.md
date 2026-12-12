# Atlas: credits and licences

Every file Atlas loads is stored here, in this folder; the page makes no external requests.
Licences were checked on each source's own page on **2026-12-10** (before downloading).
Downloads went into a scratch folder first and were only resized (macOS `sips`), never run.

| File (`assets/`) | Size | Source | Licence |
|---|---|---|---|
| `earth_day.jpg` | 2048x1024 | NASA Blue Marble (NASA Earth Observatory / Visible Earth), via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Whole_world_-_land_and_oceans.jpg (NASA's own server eoimages.gsfc.nasa.gov did not answer on 2026-12-10) | Public domain (NASA; Commons lists "Public domain"). NASA media guidelines: https://www.nasa.gov/nasa-brand-center/images-and-media/ |
| `iberia_day.jpg` | 1024x512 | Same NASA Blue Marble file (8192x4096 original from Wikimedia Commons, downloaded 2026-12-10), cropped to lon -32..6, lat 26..45 (Iberia, Azores, Madeira, Canaries) for the sharper country close-up | Public domain (NASA) |
| `earth_night.jpg` | 2048x1024 | Solar System Scope, `2k_earth_nightmap.jpg`, https://www.solarsystemscope.com/textures/ | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) |
| `earth_clouds.jpg` | 2048x1024 | Solar System Scope, `2k_earth_clouds.jpg` | CC BY 4.0 |
| `sun.jpg` | 1024x512 | Solar System Scope, `2k_sun.jpg` | CC BY 4.0 |
| `mercury.jpg` | 1024x512 | Solar System Scope, `2k_mercury.jpg` | CC BY 4.0 |
| `venus.jpg` | 1024x512 | Solar System Scope, `2k_venus_atmosphere.jpg` | CC BY 4.0 |
| `mars.jpg` | 1024x512 | Solar System Scope, `2k_mars.jpg` | CC BY 4.0 |
| `jupiter.jpg` | 1024x512 | Solar System Scope, `2k_jupiter.jpg` | CC BY 4.0 |
| `saturn.jpg` | 1024x512 | Solar System Scope, `2k_saturn.jpg` | CC BY 4.0 |
| `saturn_ring.png` | 512x32 | Solar System Scope, `2k_saturn_ring_alpha.png` | CC BY 4.0 |
| `uranus.jpg` | 1024x512 | Solar System Scope, `2k_uranus.jpg` | CC BY 4.0 |
| `neptune.jpg` | 1024x512 | Solar System Scope, `2k_neptune.jpg` | CC BY 4.0 |
| `moon.jpg` | 512x256 | Solar System Scope, `2k_moon.jpg` | CC BY 4.0 |
| `borders.json` | 8 KB | Natural Earth 1:50m Admin 0 Countries, https://github.com/nvkelso/natural-earth-vector (`geojson/ne_50m_admin_0_countries.geojson`); only Portugal (incl. Azores, Madeira) and Spain (incl. Balearics, Canaries), outer rings, Douglas-Peucker 0.02°, 3 decimals | Public domain ("Everything here is public domain", LICENSE.md of the Natural Earth repo; terms https://www.naturalearthdata.com/about/terms-of-use/) |
| `vendor/three.module.min.js` | | three.js r187, https://github.com/mrdoob/three.js | MIT (`vendor/three.LICENSE`) |

Solar System Scope wording on its page: textures "Distributed under Attribution 4.0 International license: You may use,
adapt, and share these textures for any purpose". The Atlas page shows a small credits line:
"Textures: Solar System Scope (CC BY 4.0), NASA Blue Marble, Natural Earth".

Drawn by code or by hand (ours): galaxy and stars, glow sprites, flags (SVG), landmark drawings (SVG, `landmarks.js`, simple drawings made by us for Atlas; no photos).

Dinosaur story frames (`assets/dino-hit/`, `assets/dino-miss/`, `assets/dino-drift/` and their `-720/` TV copies, #1215):
rendered by us in Blender from our own scenes. The ancient continents come from Scotese, C.R. & Wright, N. (2018),
PALEOMAP Paleodigital Elevation Models (PaleoDEMS) for the Phanerozoic, Zenodo, https://doi.org/10.5281/zenodo.5460860
(CC BY 4.0); colours, smoothing and noise are ours. Today's Earth: NASA Blue Marble, Solar System Scope (as above).
The credits line on the page names PALEOMAP too. Hits / Misses button pictures (`assets/dino-ui/`): rendered by us.
