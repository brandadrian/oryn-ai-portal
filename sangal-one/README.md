# SANGAL ONE

3D game in St. Gallen (summer): walk around freely, drive a car, ride the bus, visit shops, use the shop guide.
Live at **https://sangalone.oryn.brandadrian.com**, served statically by nginx (`docker-compose.yml`). Traefik in oryn-gateway reads the labels.

The planned extension to 2027 and 1910 is described in the [documentation](docs/README.md).

## Structure

```
sangal-one/
├── docker-compose.yml     nginx + Traefik labels
├── docs/                  see docs/README.md
│   ├── requirements/      what the game must do
│   ├── architecture/      how it is built, districts
│   ├── plan/              implementation plans
│   ├── ideas/             ideas without a plan
│   └── assets/            sources/ (licence of every image, reference photos), images/ (screenshots, not served)
├── tools/                 turns the raw geodata into src/data/2027, preview
├── material/              downloaded raw geodata, around 400 MB (not in Git)
└── src/                   served
    ├── index.html         markup only, loads CSS and scripts
    ├── css/               one file per topic
    ├── data/city.json     OSM city data of the current city
    ├── data/2027/         measured city: terrain, buildings, tiles of the districts, names, texts
    ├── assets/images/
    │   ├── textures/      Poly Haven (CC0)
    │   └── generated/     AI-generated market goods and faces
    ├── js/
    │   ├── vendor/        three.js r160
    │   ├── core/          boot (loads data, then the scripts in order), assets (image paths), renderer, parts, merge, loop
    │   │   └── quality/   levels good, medium, low and the adaptation of low
    │   ├── city/          terrain, facades (facade kit), trees, street, measured, districts, district-build, decks (bridges, underpasses), water
    │   │   ├── old-town/  houses by street, abbey, market, oldtown-details, landmarks (current city)
    │   │   └── places/    hand-built places: station, centre, lounge (Roter Platz), espenmoos, south, muehlegg, stadium, places, churches
    │   ├── people/        people, player, pedestrians, reactions
    │   ├── traffic/       vehicles, traffic, bus-data, bus-rides, district-life (traffic and people in the districts)
    │   ├── audio/         sound, radio
    │   └── ui/            touch, input, camera, travel, citymap, guide, info, place-info
    └── versionen/         older versions as single files (altstadt, blaue-stunde)
```

The game scripts are classic scripts and share the global scope. The order in `js/core/boot.js` matters:
`city/street.js` finally places all boxes and surfaces on the terrain and combines them into instances, later files add no more of them.

## Two cities

| Address | City | Scripts |
|---|---|---|
| `/` | Current city with estimated heights on flat ground | `city.js`, `landmarks.js` |
| `/?stadt=echt` | Measured old town with real slopes, building heights and roofs and facades of the real streets (plan-001, stages 2 to 4) | `houses*.js`, `measured.js`, `abbey.js`, `market-houses.js`, `market.js`, `data/2027/` |

In the measured city the districts from St. Fiden to Winkeln are loaded in tiles around the player, see [docs/architecture/districts.md](docs/architecture/districts.md). Hand-built places are in `src/js/city/places/`. New states are shown at `/vorschau/?stadt=echt` with `tools/preview.sh FOLDER`, the normal address stays as it is.

Everything else is shared. `ground(x,z)` in `terrain.js` gives the height of the ground and is 0 in the current city.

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

Live: `docker compose up -d` in this folder. Because `src/` is mounted, changes take effect immediately.

## Controls

PC: WASD walk/drive, drag the mouse to look around, Shift sprint, space bar hop (brake in the car), E enter/leave vehicles, next to a bus E rides along and F drives it, F changes the view in the bus, H horn, T radio station, N sound on/off,
M map (click a place to jump there), L hotspots, I all controls and picture quality, 1–9 places, R restart. Phone: joystick on the right (walks in the pushed direction), buttons on the left, swipe to look around, tap the small map to open the large one, tap a place to jump there.
