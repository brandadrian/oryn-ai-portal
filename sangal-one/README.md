# SANGAL ONE

3D game in St. Gallen (summer): walk around freely, drive a car, ride the bus, visit shops, use the shop guide.
Live at **https://sangalone.oryn.brandadrian.com**, served statically by nginx (`docker-compose.yml`). Traefik in oryn-gateway reads the labels.

The planned extension to 2027 and 1910 is described in the [documentation](docs/README.md).

## Structure

```
sangal-one/
├── docker-compose.yml     nginx + Traefik labels
├── QUELLEN.md             source and licence of every image
├── docs/                  plan, requirements, architecture
├── screenshots/           preview images (not served)
├── tools/                 turns the raw geodata into src/data/2027
├── material/              downloaded raw geodata, around 400 MB (not in Git)
└── src/                   served
    ├── index.html         markup only, loads CSS and scripts
    ├── css/               game.css, shop.css, guide.css, touch.css, life.css, info.css, bus.css
    ├── data/city.json     OSM city data (buildings/streets, trees)
    ├── data/2027/         measured old town: terrain, buildings, footprints, trees, lights, fountains, house numbers and shop names
    ├── assets/img/
    │   ├── textures/      Poly Haven (CC0)
    │   └── generated/     AI-generated market goods, faces, shop counter
    ├── js/
    │   ├── vendor/three.min.js   three.js r160
    │   ├── assets.js      image paths
    │   ├── touch.js       touch controls (only active on touch devices)
    │   ├── boot.js        loads the city data, then the game scripts in order
    │   ├── world/         renderer, terrain, parts, facades (facade kit), trees, street, people: builds the scene. Current city: city, landmarks. Measured city: measured, houses (Spisergasse), houses-east, houses-west, market-houses (one entry per known house), abbey (cathedral, St. Laurenzen), market (Waaghaus, Karlstor, Marktplatz, Bohl), oldtown-details (fountains, paving, museums, hotels), merge (few meshes and textures). Districts: districts, district-build, decks (bridges, underpasses), water
    │   └── game/          player, pedestrians, vehicles, traffic, reactions, sound, radio, camera, travel, shops, guide, input, loop: game logic. bus-data and bus-rides (lines, riding along), district-life (traffic and people in the districts), place-info (texts, hotspots), quality (resolution and detail suited to the device)
    │   └── districts/     hand-built places: station, centre, lounge (Roter Platz), espenmoos, south (Drei Weieren, St. Georgen), muehlegg, stadium, places (university, Olma, theatre, hospital), churches
    └── versionen/         older versions as single files (altstadt, blaue-stunde)
```

The game scripts are classic scripts and share the global scope. The order in `js/boot.js` matters:
`world/street.js` finally places all boxes and surfaces on the terrain and combines them into instances, later files add no more of them.

## Two cities

| Address | City | Scripts |
|---|---|---|
| `/` | Current city with estimated heights on flat ground | `city.js`, `landmarks.js` |
| `/?stadt=echt` | Measured old town with real slopes, building heights and roofs and facades of the real streets (plan-001, stages 2 to 4) | `houses*.js`, `measured.js`, `abbey.js`, `market-houses.js`, `market.js`, `data/2027/` |

In the measured city the districts from St. Fiden to Winkeln are loaded in tiles around the player, see [docs/districts.md](docs/districts.md). Hand-built places are in `src/js/districts/`. New states are shown at `/vorschau/?stadt=echt` with `tools/preview.sh FOLDER`, the normal address stays as it is.

Everything else is shared. `ground(x,z)` in `terrain.js` gives the height of the ground and is 0 in the current city.

Individual houses are described in `world/houses.js`, `houses-east.js`, `houses-west.js` and `market-houses.js`: colour, windows, oriel, shop names, `face` for the main side. The key is the OSM building id. All other houses get a random but stable style with their real shop names from `data/2027/houses.json`.

All sounds and the four radio stations are generated in the browser (`game/sound.js`, `game/radio.js`), there are no audio files. Traffic finds its lanes from the OSM streets and the free space at start (`game/traffic.js`).

To rebuild the measured data:

```
tools/fetch_2027.sh
python3 -m venv tools/.venv && tools/.venv/bin/pip install numpy scipy pillow requests "laspy[lazrs]"
tools/.venv/bin/python tools/build_2027.py
tools/fetch_city.sh                # districts, about 1 GB of raw data
systemd-run --user --scope -p MemoryMax=5G tools/.venv/bin/python tools/build_city.py
python3 tools/shops_2027.py        # house numbers and shops from OpenStreetMap
python3 tools/build_decks.py       # bridges and underpasses
python3 tools/build_bus.py OUT.js  # bus lines and stops (js/game/bus-data.js) from OpenStreetMap routes
```

`tools/ask_local.py "question" picture.jpg` sends small, checkable work to a local language model. It sorted the shops (`data/2027/shop-kinds.json`) and drafted the place texts (`data/2027/place-texts.json`), both were checked afterwards.

## Run locally

Textures and city data are loaded at runtime, so open the game via a web server (not as a file):

```
cd src && python3 -m http.server 8000   # http://localhost:8000
```

Live: `docker compose up -d` in this folder. Because `src/` is mounted, changes take effect immediately.

## Controls

PC: WASD walk/drive, drag the mouse to look around, Shift sprint, space bar hop (brake in the car), E enter/leave vehicles, next to a bus E rides along and F drives it, F changes the view in the bus, H horn, T radio station, N sound on/off,
M map (click a place to jump there), L hotspots, I all controls, 1–9 places, R restart. Phone: joystick on the right (walks in the pushed direction), buttons on the left, swipe to look around, tap the small map to open the large one, tap a place to jump there.
