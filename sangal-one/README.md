# SANGAL ONE

3D game in St. Gallen (summer): walk around freely, drive a car, ride the bus, visit shops, use the shop guide.
Live at **https://sangalone.oryn.brandadrian.com**, served statically by nginx (`docker-compose.yml`). Traefik in oryn-gateway reads the labels.

The planned extension to 2027 and 1910 is described in the [documentation](docs/README.md).

## Structure

```
sangal-one/
├── docker-compose.yml     nginx + Traefik labels
├── docs/                  see docs/README.md
│   ├── software-requirements-specification.md   what the game must do
│   ├── software-architecture-specification.md   how it is built
│   ├── districts.md       the districts
│   ├── adr/               why it is built this way
│   ├── plan/              implementation plans
│   ├── ideas/             ideas without a plan
│   └── assets/            sources/ (licence of every image, reference photos), images/ (screenshots, not served)
├── tools/                 turns the raw geodata into public/data/2027, preview
├── material/              downloaded raw geodata, around 400 MB (not in Git)
└── src/                   source code, built into dist/
    ├── index.html         markup only, loads CSS and scripts
    ├── css/               one file per topic
    ├── data/city.json     OSM streets and outlines of the old town (names, small map, data preparation)
    ├── data/2027/         measured city: terrain, buildings, tiles of the districts, names, texts
    ├── assets/images/
    │   ├── textures/      Poly Haven (CC0)
    │   └── generated/     AI-generated market goods and faces
    ├── js/
    │   ├── vendor/        three.js r160
    │   ├── core/          boot (loads data, then the scripts in order), assets (image paths), renderer, parts, merge, loop
    │   │   └── quality/   levels good, medium, low and the adaptation of low
    │   ├── city/          terrain, facades (facade kit), trees, street, measured, districts, district-build, decks (bridges, underpasses), water
    │   │   ├── old-town/  houses by street, abbey, market, oldtown-details
    │   │   └── places/    hand-built places: station, centre, lounge (Roter Platz), espenmoos, south, muehlegg, stadium, places, churches
    │   ├── people/        people, player, pedestrians, reactions
    │   ├── traffic/       vehicles, traffic, bus-data, bus-rides, district-life (traffic and people in the districts)
    │   ├── audio/         sound, radio
    │   └── ui/            touch, input, camera, travel, citymap, guide, info, place-info
    └── versionen/         older versions as single files (altstadt, blaue-stunde)
```

The game scripts are classic scripts and share the global scope. The order in `js/core/boot.js` matters:
`city/street.js` finally places all boxes and surfaces on the terrain and combines them into instances, later files add no more of them.

## The city

The old town comes from measured data (`measured.js` with real slopes, building heights and roofs). The districts from St. Fiden to Winkeln are loaded in tiles around the player, see [docs/districts.md](docs/districts.md). Hand-built places are in `src/legacy/city/places/`. `ground(x,z)` in `terrain.js` gives the height of the ground.

New states are shown at `/vorschau/` with `tools/preview.sh FOLDER` before they go live. The simplified first city was removed on 2 January 2027, the tag `sangal-one-first-city` holds the last live version with it.

Individual houses are described in `city/old-town/houses.js`, `houses-east.js`, `houses-west.js` and `market-houses.js`: colour, windows, oriel, shop names, `face` for the main side. The key is the OSM building id. All other houses get a random but stable style with their real shop names from `data/2027/houses.json`.

All sounds and the four radio stations are generated in the browser (`audio/sound.js`, `audio/radio.js`), there are no audio files. Traffic finds its lanes from the OSM streets and the free space at start (`traffic/traffic.js`).

To rebuild the measured data:

```
tools/fetch_2027.sh
python3 -m venv tools/.venv && tools/.venv/bin/pip install numpy scipy pillow requests "laspy[lazrs]"
tools/.venv/bin/python tools/build_2027.py
tools/fetch_city.sh                # districts, about 1 GB of raw data
systemd-run --user --scope -p MemoryMax=5G tools/.venv/bin/python tools/build_city.py
python3 tools/shops_2027.py        # house numbers and shops from OpenStreetMap
python3 tools/build_decks.py       # bridges and underpasses
python3 tools/build_bus.py OUT.js  # bus lines and stops (js/traffic/bus-data.js) from OpenStreetMap routes
```

`tools/ask_local.py "question" picture.jpg` sends small, checkable work to a local language model. It sorted the shops (`data/2027/shop-kinds.json`) and drafted the place texts (`data/2027/place-texts.json`), both were checked afterwards.

## Run locally

Textures and city data are loaded at runtime, so open the game via a web server (not as a file):

```
cd src && python3 -m http.server 8000   # http://localhost:8000
```

Hosting: `docker compose up -d` serves the folder `site/`. `tools/preview.sh FOLDER` builds the game and shows it under `/vorschau/`. After it was seen there, `tools/publish.sh FOLDER` makes exactly this version live and keeps the version before in `site-before/`.

## Controls

PC: WASD walk/drive, drag the mouse to look around, Shift sprint, space bar hop (brake in the car), E enter/leave vehicles, next to a bus E rides along and F drives it, F changes the view in the bus, H horn, T radio station, N sound on/off,
M map (click a place to jump there), L hotspots, I all controls and picture quality, 1–9 places, R restart. Phone: joystick on the right (walks in the pushed direction), buttons on the left, swipe to look around, tap the small map to open the large one, tap a place to jump there.
