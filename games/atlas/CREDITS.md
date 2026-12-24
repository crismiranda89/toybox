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
| `places/eu-al*.jpg` | "Theth Church Albania.jpg", peter_h | https://commons.wikimedia.org/wiki/File:Theth_Church_Albania.jpg | CC0 (https://creativecommons.org/publicdomain/zero/1.0/) |
| `places/eu-ad*.jpg` | "Església de Sant Joan de Caselles - 10.jpg", fer55 | https://commons.wikimedia.org/wiki/File:Esgl%C3%A9sia_de_Sant_Joan_de_Caselles_-_10.jpg | CC BY-SA 2.0 (https://creativecommons.org/licenses/by-sa/2.0) |
| `places/eu-at*.jpg` | "Hallstatt - Zentrum .JPG", C.Stadler/Bwag | https://commons.wikimedia.org/wiki/File:Hallstatt_-_Zentrum_.JPG | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-by*.jpg` | "Комплекс Мирского замка.JPG", Вадзім Новикаў | https://commons.wikimedia.org/wiki/File:%D0%9A%D0%BE%D0%BC%D0%BF%D0%BB%D0%B5%D0%BA%D1%81_%D0%9C%D0%B8%D1%80%D1%81%D0%BA%D0%BE%D0%B3%D0%BE_%D0%B7%D0%B0%D0%BC%D0%BA%D0%B0.JPG | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-be*.jpg` | "Grand-Place, Brussels - panorama, June 2018.jpg", Celuici | https://commons.wikimedia.org/wiki/File:Grand-Place,_Brussels_-_panorama,_June_2018.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-ba*.jpg` | "Mostar Old Town Panorama 2007.jpg", Ramirez | https://commons.wikimedia.org/wiki/File:Mostar_Old_Town_Panorama_2007.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-bg*.jpg` | "Rila Monastery, August 2013.jpg", Raggatt2000 | https://commons.wikimedia.org/wiki/File:Rila_Monastery,_August_2013.jpg | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-hr*.jpg` | "The walls of the fortress and View of the old city. panorama.jpg", Zysko serhii | https://commons.wikimedia.org/wiki/File:The_walls_of_the_fortress_and_View_of_the_old_city._panorama.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-cy*.jpg` | "Roca de Afrodita, Chipre, 2021-12-10, DD 65.jpg", Diego Delso | https://commons.wikimedia.org/wiki/File:Roca_de_Afrodita,_Chipre,_2021-12-10,_DD_65.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-cz*.jpg` | "Karlův most Praha, Staré Město 20170810 007.jpg", Tilman2007 | https://commons.wikimedia.org/wiki/File:Karl%C5%AFv_most_Praha,_Star%C3%A9_M%C4%9Bsto_20170810_007.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-dk*.jpg` | "The Nyhavn Canal 3.jpg", European Commission | https://commons.wikimedia.org/wiki/File:The_Nyhavn_Canal_3.jpg | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0) |
| `places/eu-ee*.jpg` | "Raekoja plats at night.jpg", Jorge Franganillo | https://commons.wikimedia.org/wiki/File:Raekoja_plats_at_night.jpg | CC BY 2.0 (https://creativecommons.org/licenses/by/2.0) |
| `places/eu-fi*.jpg` | "Olavinlinna Savonlinna Finland.jpg", HENKKA5 | https://commons.wikimedia.org/wiki/File:Olavinlinna_Savonlinna_Finland.jpg | CC0 (https://creativecommons.org/publicdomain/zero/1.0/) |
| `places/eu-fr*.jpg` | "La Tour Eiffel vue de la Tour Saint-Jacques, Paris août 2014 (2).jpg", Yann Caradec | https://commons.wikimedia.org/wiki/File:La_Tour_Eiffel_vue_de_la_Tour_Saint-Jacques,_Paris_ao%C3%BBt_2014_(2).jpg | CC BY-SA 2.0 (https://creativecommons.org/licenses/by-sa/2.0) |
| `places/eu-de*.jpg` | "Schloss Neuschwanstein (45 mm).jpg", AuHaidhausen | https://commons.wikimedia.org/wiki/File:Schloss_Neuschwanstein_(45_mm).jpg | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0) |
| `places/eu-gr*.jpg` | "Navagio, Zante 01.jpg", Wilnel José Verdú Guerrero | https://commons.wikimedia.org/wiki/File:Navagio,_Zante_01.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-hu*.jpg` | "Hungarian Parliament Building from across the Danube, 2025-01-11.jpg", Kilyann Le Hen | https://commons.wikimedia.org/wiki/File:Hungarian_Parliament_Building_from_across_the_Danube,_2025-01-11.jpg | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0) |
| `places/eu-is*.jpg` | "Idyllic landscape with a waterfall (Unsplash).jpg", Robert Lukeman | https://commons.wikimedia.org/wiki/File:Idyllic_landscape_with_a_waterfall_(Unsplash).jpg | CC0 (https://creativecommons.org/publicdomain/zero/1.0/) |
| `places/eu-ie*.jpg` | "Cliffs-Of-Moher-OBriens-From-South.JPG", Bjørn Christian Tørrissen | https://commons.wikimedia.org/wiki/File:Cliffs-Of-Moher-OBriens-From-South.JPG | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-it*.jpg` | "Colosseo 2020.jpg", FeaturedPics | https://commons.wikimedia.org/wiki/File:Colosseo_2020.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-xk*.jpg` | "37 Prizreni - Xhamia e Sinan Pashës - The Sinan Pasha Moscue.JPG", ShkelzenRexha | https://commons.wikimedia.org/wiki/File:37_Prizreni_-_Xhamia_e_Sinan_Pash%C3%ABs_-_The_Sinan_Pasha_Moscue.JPG | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-lv*.jpg` | "Riga (33844464828).jpg", Jorge Franganillo | https://commons.wikimedia.org/wiki/File:Riga_(33844464828).jpg | CC BY 2.0 (https://creativecommons.org/licenses/by/2.0) |
| `places/eu-li*.jpg` | "Liechtenstein asv2022-10 img22 Vaduz Schloss.jpg", A.Savin | https://commons.wikimedia.org/wiki/File:Liechtenstein_asv2022-10_img22_Vaduz_Schloss.jpg | FAL (https://artlibre.org/licence/lal/en/) |
| `places/eu-lt*.jpg` | "Traku pilis by Augustas Didzgalvis.jpg", BigHead | https://commons.wikimedia.org/wiki/File:Traku_pilis_by_Augustas_Didzgalvis.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-lu*.jpg` | "Burg Vianden, Luxemburg.jpg", Jeff Croisé | https://commons.wikimedia.org/wiki/File:Burg_Vianden,_Luxemburg.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-mt*.jpg` | "St Sebastian Curtain (cropped).jpg", Mandyy88 | https://commons.wikimedia.org/wiki/File:St_Sebastian_Curtain_(cropped).jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-md*.jpg` | "Сорокская крепость Cetatea Soroca Soroca Fortress (42928890910).jpg", Photobank MD | https://commons.wikimedia.org/wiki/File:%D0%A1%D0%BE%D1%80%D0%BE%D0%BA%D1%81%D0%BA%D0%B0%D1%8F_%D0%BA%D1%80%D0%B5%D0%BF%D0%BE%D1%81%D1%82%D1%8C_Cetatea_Soroca_Soroca_Fortress_(42928890910).jpg | CC0 (https://creativecommons.org/publicdomain/zero/1.0/) |
| `places/eu-mc*.jpg` | "Panorama von Monaco-La Turbie.jpg", Tobi 87 | https://commons.wikimedia.org/wiki/File:Panorama_von_Monaco-La_Turbie.jpg | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-me*.jpg` | "Sveti Stefan (06).jpg", Marcin Konsek | https://commons.wikimedia.org/wiki/File:Sveti_Stefan_(06).jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-nl*.jpg` | "Zaanstad Zaanse Schans 22.jpg", Zairon | https://commons.wikimedia.org/wiki/File:Zaanstad_Zaanse_Schans_22.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-mk*.jpg` | "Church of St. John at Kaneo 6.jpg", kallerna | https://commons.wikimedia.org/wiki/File:Church_of_St._John_at_Kaneo_6.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-no*.jpg` | "Geirangerfjord .jpg", Andreas Trepte | https://commons.wikimedia.org/wiki/File:Geirangerfjord_.jpg | CC BY-SA 2.5 (https://creativecommons.org/licenses/by-sa/2.5) |
| `places/eu-pl*.jpg` | "Sukiennice and Main Market Square Krakow Poland.JPG", Jorge Lascar | https://commons.wikimedia.org/wiki/File:Sukiennice_and_Main_Market_Square_Krakow_Poland.JPG | CC BY 2.0 (https://creativecommons.org/licenses/by/2.0) |
| `places/eu-ro*.jpg` | "Castelul Bran2.jpg", Dobre Cezar | https://commons.wikimedia.org/wiki/File:Castelul_Bran2.jpg | CC BY-SA 3.0 ro (https://creativecommons.org/licenses/by-sa/3.0/ro) |
| `places/eu-ru*.jpg` | "Peterhof Palace, Saint Petersburg, Russia (44408938295).jpg", Ninara | https://commons.wikimedia.org/wiki/File:Peterhof_Palace,_Saint_Petersburg,_Russia_(44408938295).jpg | CC BY 2.0 (https://creativecommons.org/licenses/by/2.0) |
| `places/eu-sm*.jpg` | "View of Mount Titano - San Marino.jpg", Commonists | https://commons.wikimedia.org/wiki/File:View_of_Mount_Titano_-_San_Marino.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-rs*.jpg` | "Golubac Fortress 01.jpg", Ynhockey | https://commons.wikimedia.org/wiki/File:Golubac_Fortress_01.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-sk*.jpg` | "Bojnice (Bojnitz) Castle (by Pudelek).jpg", Pudelek | https://commons.wikimedia.org/wiki/File:Bojnice_(Bojnitz)_Castle_(by_Pudelek).jpg | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-si*.jpg` | "Lake Bled from the Mountain.jpg", Canadianhockey91 | https://commons.wikimedia.org/wiki/File:Lake_Bled_from_the_Mountain.jpg | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-es*.jpg` | "Granada - View from Mirador de San Nicolás - 02.jpg", Diego Delso | https://commons.wikimedia.org/wiki/File:Granada_-_View_from_Mirador_de_San_Nicol%C3%A1s_-_02.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-se*.jpg` | "1285Kalmar slott.jpg", L.G.foto | https://commons.wikimedia.org/wiki/File:1285Kalmar_slott.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-ch*.jpg` | "20190725 Oeschinensee-Panorama, Kandersteg (06540-42 stitch).jpg", Günter Seggebäing | https://commons.wikimedia.org/wiki/File:20190725_Oeschinensee-Panorama,_Kandersteg_(06540-42_stitch).jpg | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-ua*.jpg` | "80-391-0151 Kyiv St.Sophia's Cathedral RB 18 2 (cropped).jpg", Rbrechko | https://commons.wikimedia.org/wiki/File:80-391-0151_Kyiv_St.Sophia%27s_Cathedral_RB_18_2_(cropped).jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |
| `places/eu-gb*.jpg` | "Tower Bridge at Dawn.jpg", Fuzzypiggy | https://commons.wikimedia.org/wiki/File:Tower_Bridge_at_Dawn.jpg | CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0) |
| `places/eu-va*.jpg` | "Basilica di San Pietro in Vaticano September 2015-1a.jpg", Alvesgaspar | https://commons.wikimedia.org/wiki/File:Basilica_di_San_Pietro_in_Vaticano_September_2015-1a.jpg | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0) |

Outlines of the European countries (`assets/europe.json`) and of Japan (`assets/borders.json`): Natural Earth, public domain,
https://www.naturalearthdata.com/ (made simpler with `tools/make-europe-borders.py`).

Voice of the places (`audio/places/`): recorded by us with `tools/make-places-audio.py`.

Santa's laughs (`audio/santa/laugh1..5.mp3`): "Santa Claus, Oh Oh Oh" #1 to #5, Joseph Sardin, BigSoundBank, CC0 (public domain),
https://bigsoundbank.com/santa-claus-oh-oh-oh-4-s2077.html (made deeper and warmer with `tools/make-santa-laughs.py`).
