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

Drawn by code or by hand (ours): galaxy and stars, glow sprites, flags (SVG), fact icons (SVG, `landmarks.js`).

Dinosaur story frames (`assets/dino-hit/`, `assets/dino-miss/`, `assets/dino-drift/` and their `-720/` TV copies, #1215):
rendered by us in Blender from our own scenes. The ancient continents come from Scotese, C.R. & Wright, N. (2018),
PALEOMAP Paleodigital Elevation Models (PaleoDEMS) for the Phanerozoic, Zenodo, https://doi.org/10.5281/zenodo.5460860
(CC BY 4.0); colours, smoothing and noise are ours. Today's Earth: NASA Blue Marble, Solar System Scope (as above).
The credits line on the page names PALEOMAP too. Hits / Misses button pictures (`assets/dino-ui/`): rendered by us.

## Photos of places

From Wikimedia Commons, downloaded 2026-12-24. Changes: resized (`-s` also cropped) and recompressed; the resized files stay
under the same licence as the original. Each photo's author and licence are also shown on screen when it is opened.

| File (`assets/`) | Title, author | Source | Licence |
|---|---|---|---|
| `places/belem*.jpg` | "Torre de Belém, Lisboa, Portugal, 2012-05-12, DD 16.JPG", Diego Delso | https://commons.wikimedia.org/wiki/File:Torre_de_Bel%C3%A9m,_Lisboa,_Portugal,_2012-05-12,_DD_16.JPG | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/tram*.jpg` | "Tramway place Cathédrale Lisbonne 6.jpg", Chabe01 | https://commons.wikimedia.org/wiki/File:Tramway_place_Cath%C3%A9drale_Lisbonne_6.jpg | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0) |
| `places/bridge*.jpg` | "View of Ponte 25 de Abril from the Tagus River, 20250604 1930 9534.jpg", Jakub Hałun | https://commons.wikimedia.org/wiki/File:View_of_Ponte_25_de_Abril_from_the_Tagus_River,_20250604_1930_9534.jpg | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0) |
| `places/pena*.jpg` | "Palácio Nacional da Pena, Sintra, Portugal, 20250606 1155 0104.jpg", Jakub Hałun | https://commons.wikimedia.org/wiki/File:Pal%C3%A1cio_Nacional_da_Pena,_Sintra,_Portugal,_20250606_1155_0104.jpg | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0) |
| `places/porto*.jpg` | "Puente Don Luis I, Oporto, Portugal, 2012-05-09, DD 13.JPG", Diego Delso | https://commons.wikimedia.org/wiki/File:Puente_Don_Luis_I,_Oporto,_Portugal,_2012-05-09,_DD_13.JPG | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/guimaraes*.jpg` | "Castelo de Guimaraes (2).jpg", Krzysztof Golik | https://commons.wikimedia.org/wiki/File:Castelo_de_Guimaraes_(2).jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/fuji*.jpg` | "View towards Mount Fuji from Arakurayama Sengen Park in Fujiyoshida, Yamanashi, Japan, 2024 May - 2.jpg", Ximonic (Simo Räsänen) | https://commons.wikimedia.org/wiki/File:View_towards_Mount_Fuji_from_Arakurayama_Sengen_Park_in_Fujiyoshida,_Yamanashi,_Japan,_2024_May_-_2.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/train*.jpg` | "Series-N700a-Mt.Fuji.jpg", MaedaAkihiko | https://commons.wikimedia.org/wiki/File:Series-N700a-Mt.Fuji.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/torii*.jpg` | "Torii path with lantern at Fushimi Inari Taisha Shrine, Kyoto, Japan.jpg", Basile Morin | https://commons.wikimedia.org/wiki/File:Torii_path_with_lantern_at_Fushimi_Inari_Taisha_Shrine,_Kyoto,_Japan.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/bamboo*.jpg` | "Bamboo Forest, Arashiyama, Kyoto, Japan.jpg", Basile Morin | https://commons.wikimedia.org/wiki/File:Bamboo_Forest,_Arashiyama,_Kyoto,_Japan.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/himeji*.jpg` | "Himeji castle in may 2015.jpg", Nikos Kitsakis | https://commons.wikimedia.org/wiki/File:Himeji_castle_in_may_2015.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/tokyo*.jpg` | "Tokyo Tower, Minato City.jpg", David Kernan | https://commons.wikimedia.org/wiki/File:Tokyo_Tower,_Minato_City.jpg | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0) |
| `places/chichen*.jpg` | "Chichen Itza 3.jpg", Daniel Schwen | https://commons.wikimedia.org/wiki/File:Chichen_Itza_3.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/guanajuato*.jpg` | "Historic Town of Guanajuato Feb 2020 180.jpg", Yamen | https://commons.wikimedia.org/wiki/File:Historic_Town_of_Guanajuato_Feb_2020_180.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/teotihuacan*.jpg` | "Pyramid of the Sun, Teotihuacan, from path to parking lot.jpg", Daniel Case | https://commons.wikimedia.org/wiki/File:Pyramid_of_the_Sun,_Teotihuacan,_from_path_to_parking_lot.jpg | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/bellasartes*.jpg` | "Palacio de Bellas Artes, México D.F., México, 2013-10-13, DD 40.jpg", Diego Delso | https://commons.wikimedia.org/wiki/File:Palacio_de_Bellas_Artes,_M%C3%A9xico_D.F.,_M%C3%A9xico,_2013-10-13,_DD_40.jpg | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |

Voice of the places (`audio/places/`): recorded by us with `tools/make-places-audio.py`.
