# SANGAL ONE

<img src="docs/assets/images/logo.svg" alt="SANGAL ONE" width="420" />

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
│   ├── glimmer-findings.md  experience with the local model
│   └── assets/            sources/ (licence of every image, reference photos), images/ (screenshots, not served)
├── tools/                 data preparation, checks, preview and publishing
├── material/              downloaded raw geodata, around 400 MB (not in Git)
├── public/                served as it is
│   ├── data/2027/         measured city: terrain, buildings, tiles of the districts, names, texts
│   ├── assets/            textures (Poly Haven, CC0), generated pictures, voices
│   └── versionen/         older versions as single files (altstadt, blaue-stunde)
├── tests/                 unit/ and browser/
└── src/                   source code, built into dist/
    ├── content/           shops, signs and sentences as JSON, each with a schema
    ├── domain/            rules without Three.js and without the browser
    ├── world/, audio/     everything that is drawn or heard
    ├── ui/                menus, buttons, map and styles
    ├── years/             what belongs to one year
    └── app/               start and loop, parts/ connects everything else
```

The structure is explained in the [architecture](docs/software-architecture-specification.md#folders), the move to TypeScript in [plan-005](docs/plan/plan-005-code-structure.md).

## Run it locally

Everything is in the repository, including the city data (about 100 MB). Either [Node.js](https://nodejs.org) 22.12 or newer is installed, or Docker.

**With Node.js**, the same on Linux, Mac and Windows:

```
git clone https://github.com/brandadrian/oryn-ai-portal.git
cd oryn-ai-portal/sangal-one
npm install
npm run dev
```

The game is then at **http://localhost:5173** and reloads after every change of a file. Ctrl+C stops it.

`npm run build` writes the finished game into the folder `dist/`, `npx vite preview` shows it at http://localhost:4173. `dist/` can be served by any web server. Opening `index.html` directly does not work, the browser only loads the city over http.

**With Docker only**, in the folder `sangal-one`:

| System | Command |
|---|---|
| Linux, Mac | `docker run --rm -it -p 5173:5173 -v "$PWD:/app" -w /app node:22-alpine sh -c "npm install && npm run dev -- --host"` |
| Windows (PowerShell) | `docker run --rm -it -p 5173:5173 -v "${PWD}:/app" -w /app node:22-alpine sh -c "npm install && npm run dev -- --host"` |

For the build, end the command with `npm install && npm run build`. The scripts in `tools/` below need a shell, on Windows in WSL.

## Work on the game

The checks run in containers, only Docker is needed.

| Command | What it does |
|---|---|
| `tools/node.sh npm install` | Once after cloning |
| `tools/node.sh npm run check` | Types, linter, format, folder rules, unit tests and build |
| `tools/test.sh` | All browser tests on PC and phone, prints only failures |
| `tools/test.sh hotspots Olma` | One group and one place. Groups: start, hotspots, play, session, pictures, memory, speed |
| `tools/test.sh pictures --accept` | Takes the current pictures as the reference, before a change |
| `tools/preview.sh FOLDER` | Builds and shows the game under `/vorschau/`. FOLDER is the live folder with `docker-compose.yml` |
| `tools/publish.sh FOLDER` | Makes the version of the preview live and checks the address. The version before stays in `site-before/` |

## The city

The old town comes from measured data (`src/world/city/` with real slopes, building heights and roofs). The districts from St. Fiden to Winkeln are loaded in tiles around the player, see [docs/districts.md](docs/districts.md). Hand-built places are in `src/world/places/`. `game.ground(x,z)` gives the height of the ground.

New states are shown at `/vorschau/` before they go live. The simplified first city was removed on 2 January 2027, the tag `sangal-one-first-city` holds the last live version with it.

Individual houses are described in `src/content/2027/` (`spisergasse.json`, `west-lanes.json`, `east-lanes.json`, `market-square.json`): colour, windows, oriel, shop names, `face` for the main side. The key is the OSM building id. All other houses get a random but stable style with their real shop names from `data/2027/houses.json`.

All sounds and the six radio stations are generated in the browser (`src/audio/`, rules and songs in `src/domain/audio/` and `src/content/2027/radio.json`), only the voices of the figures are prepared files. Traffic finds its lanes from the OSM streets and the free space at start (`src/domain/traffic/`).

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

`tools/ask_local.py "question" picture.jpg` sends small, checkable work to a local language model. What it did so far and how well is in the [findings](docs/glimmer-findings.md).

## Hosting

`docker compose up -d` serves the folder `site/`. Run it once, publishing a new version does not restart the web server.

## Controls

PC: WASD walk/drive, drag the mouse to look around, Shift sprint, space bar hop (brake in the car), E enter/leave vehicles, next to a bus E rides along and F drives it, F changes the view in the bus, H horn, T radio station, N sound on/off,
M map (click a place to jump there), L hotspots, I all controls and picture quality, 1–9 places, R restart. Phone: joystick on the right (walks in the pushed direction, pulled to the edge it runs), a button on the left names what is possible, the menu is at the top right, swipe to look around, tap the small map to open the large one, tap a place to jump there.
