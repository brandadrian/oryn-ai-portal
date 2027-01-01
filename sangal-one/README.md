# SANGAL ONE

3D game in the old town of St. Gallen (summer): walk around freely, drive a car, visit shops, use the shop guide.
Live at **https://sangalone.oryn.brandadrian.com**, served statically by nginx (`docker-compose.yml`). Traefik in oryn-gateway reads the labels.

The planned extension to 2027 and 1910 is described in the [documentation](docs/README.md).

## Structure

```
sangal-one/
├── docker-compose.yml     nginx + Traefik labels
├── QUELLEN.md             source and licence of every image
├── docs/                  plan, requirements, architecture
├── screenshots/           preview images (not served)
└── src/                   served
    ├── index.html         markup only, loads CSS and scripts
    ├── css/               game.css, shop.css, guide.css, touch.css
    ├── data/city.json     OSM city data (buildings/streets, trees)
    ├── assets/img/
    │   ├── photos/        photos from Wikimedia Commons
    │   ├── textures/      Poly Haven (CC0)
    │   └── generated/     AI-generated facades, stalls, faces
    ├── js/
    │   ├── vendor/three.min.js   three.js r160
    │   ├── assets.js      image paths and credits
    │   ├── touch.js       touch controls (only active on touch devices)
    │   ├── boot.js        loads data/city.json, then the game scripts in order
    │   ├── world/         renderer, city, landmarks, people: builds the scene
    │   └── game/          player, pedestrians, camera, travel, shops, guide, input, loop: game logic
    └── versionen/         older versions as single files (altstadt, blaue-stunde)
```

The game scripts are classic scripts and share the global scope. The order in `js/boot.js` matters:
`world/landmarks.js` finally combines all boxes and surfaces into instances, later files add no more of them.

## Run locally

Textures and city data are loaded at runtime, so open the game via a web server (not as a file):

```
cd src && python3 -m http.server 8000   # http://localhost:8000
```

Live: `docker compose up -d` in this folder. Because `src/` is mounted, changes take effect immediately.

## Controls

PC: WASD walk/drive, drag the mouse to look around, Shift sprint, space bar hop (brake in the car), E enter/leave the car and shops,
M map (click a place to jump there), L guide, B/K McDonald's/Kebap, 1–0 places, R restart. Phone: joystick on the left, buttons on the right, swipe to look around, tap the map to jump.
