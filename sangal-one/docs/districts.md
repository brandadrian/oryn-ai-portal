# Districts around the old town

How the city from St. Fiden to Winkeln is stored, loaded and drawn, and how to add to it. The old town itself is built by the `old-town-*` and `furniture/` files in `src/world/city/` and is not touched by this.

## Files

| File | Content |
|---|---|
| `tools/fetch_city.sh`, `tools/build_city.py` | Download the raw data and write the tiles. The tiles are in Git (42 MB). Run both scripts only to rebuild them (a few minutes, limit the memory to 5 GB with `systemd-run --user --scope -p MemoryMax=5G`) |
| `src/domain/city/` | Rules without drawing: tiles and their loading, heights, obstacles, street names, water, shape of the bridges |
| `src/world/city/district/` | Drawing a tile: ground, houses, trees, horizon |
| `src/world/city/bridges/`, `src/world/city/water/` | Drawing bridges and water |
| `src/app/` | State of the game, loop and quality levels |
| `districts.js`, `district-build.js`, `decks.js`, `water.js` in `src/legacy/city/` | Thin files that keep the former names for the scripts that are not converted yet |
| `src/legacy/ui/citymap.js` | Large map with zoom, jumping into a district |
| `src/legacy/city/places/*.js` | One file per hand-built place |

## Coordinates

Game coordinates in metres: x to the east, z to the **south**, y up. Height 0 is Marktplatz. An angle `a` looks along `(sin a, -cos a)`, so 0 is north and π/2 is east. A tile is 200 x 200 m. Tile `i,j` starts at `x = -345 + 200 i`, `z = -415 + 200 j`.

## Format of a tile

`public/data/2027/tiles/t{i}_{j}.tile`, little endian: length of the JSON part (uint32), JSON padded with spaces to a multiple of 4, 41 x 41 terrain heights (int16, centimetres, 5 m grid), then the triangles of all houses (int16, 2 cm steps, x and z relative to the centre of the tile, y absolute).

All numbers in the JSON are **whole centimetres relative to the centre of the tile**, heights are absolute centimetres.

| Key | Content |
|---|---|
| `houses` | `id` (OpenStreetMap way), `s` kind, `r` and `w` number of roof and wall triangles, `p` walls `[x1,z1,x2,z2,base,eaves,ridge,flags]` (1 faces a street, 2 raised), `f` footprints, `n` name, `shops` |
| `over` | Footprints of old-town houses that reach into the tile |
| `roads` | `[name, type, bridge, one-way, points]` |
| `rails`, `streams` | `[bridge, points]`, `[width, points]` |
| `areas` | `[kind, rings]`, painted in this order |
| `trees` | `[x, z, height, crown radius]` |

Kinds of houses: `town` (tall, sloped roof), `villa`, `block` (flat, tall), `modern` (flat, low), `hall` (industry, shops, large buildings), `farm`, `church`, `small` (garages and sheds, no windows).

`index.json` lists the tiles, the area and the districts. `far.bin` is the terrain on a 40 m grid for the horizon. `map_all.webp` (2 m per pixel) and `map_{a}_{b}.webp` (1000 x 1000 m, 1 m per pixel) are the map.

## Adding things

**One house:** add an entry to `QUARTER_HOUSES` in a file below `src/legacy/city/places/`: `QUARTER_HOUSES['12345'] = {wall: 0xe8dcc0, roof: 0x8a5a48, shutter: 0x3f5b49, floors: 3, shops: ['Name']}`. `hide: true` leaves the house out, so that a hand-built one can replace it. Its footprint stays an obstacle.

**A hand-built place:** `landmark('i,j', (t, group) => { ... })`. It runs every time the tile is loaded. Everything drawn inside with the shared helpers ends up in the tile and is removed with it:

- `put(kind, x, y, z, rot, width, height, depth, colour)`: part of the facade kit, `y` is absolute. Kinds: `part` (box, the origin is the centre of its front), `pane`, `frame`, `sash`, `shutter`, `hood`, `arch`, `ring`, `hip` and others, see `KIT` in `facades.js`.
- `box(x, y, z, width, height, depth, colour, angle, geometry)`: `y` is the height of the centre **above the ground**.
- `quad(material, a, b, c, d, u, v)`, `tri(...)`: surfaces with absolute heights.
- `mesh(geometry, material, x, y, z, group)`: anything else. Pass `group`.
- `ground(x, z)` gives the height. Obstacles: `t.trunks.push([x, z, radius])` for circles, `t.solids.push([x0, x1, z0, z1, [x1, z1, x2, z2, ...]])` for polygons.

New files must be listed in `boot.js` after `district-build.js`. Use own names only inside `{ ... }`, all scripts share one scope.

**Several tiles at once:** `tileHooks.push((t, phase) => ...)` runs for every tile, phase 0 before the houses are drawn and phase 1 after the hand-built places. `paintHooks.push((t, g, phase) => ...)` paints on the ground picture of a tile (canvas `g`, metres, origin in the centre), phase 0 below the streets, phase 1 on top. `QUARTER_HOUSES` also knows `shingle: true` for walls with wooden shingles.

**Hotspots and texts:** `ui/place-info.js` holds the list of hotspots `[name, area, x, z, look x, look z]`. `data/2027/place-texts.json` holds the texts `[name, x, z, text]` that appear within 38 m.

**Test address:** `#x,z,angle` starts at a place.

## Traffic and buses

`traffic/district-life.js` builds the lanes around the player from the streets of the loaded tiles, in small steps. Streets with a bus line are open to buses even if they are narrow. Living streets such as Bahnhofplatz are open to buses only. Lanes on bridges carry `deck: true`, vehicles placed there start at `deckTop`.

`traffic/bus-data.js` holds lines, termini and stops. `traffic/bus-rides.js` writes line, destination and plates on the buses, moves the joints, lets buses stop, and handles riding along. `passenger` is the bus the player rides in, or null. A bus that cannot follow its line shows `Umleitung`. Liveries are in `BUS_LOOKS` in `vehicles.js`, paint of cars in `CAR_PAINTS`, trains in `STOCK` in `city/places/station.js`.

## Bridges and underpasses

`tools/build_decks.py` joins the ways flagged as bridge, gives them heights and writes `src/content/2027/bridges.json` (run it after `build_city.py`). `src/domain/city/bridge.ts` works out the shape, `src/world/city/bridges/` draws it.

`ground(x, z)` stays the height of the terrain. `levelY` is the height of the feet or wheels, `levelOn` the bridge or underpass under them (null on the ground). `feet()` gives the height of the player. `levelPick(x, z, from)` gives the height of the surface reached from the height `from`, `deckTop(x, z)` the topmost one. Vehicles carry their height in `ve.y`; set it to `deckTop(x, z)` when placing one on a bridge, otherwise the ground applies.

The schema `src/content/schemas/bridges.ts` explains the fields of a bridge, lengths are in metres. Styles: `arch`, `stone`, `viaduct`, `truss`, left out for plain concrete.

Underpasses: `src/content/2027/underpasses.json` holds rooms, ways, openings, beams, furniture, shops and guide lines, the schema beside it explains the fields. `src/domain/underpass/` turns this into surfaces and obstacles and finds the gaps in the walls, `src/world/places/underpass/` draws it. Another underpass is one more entry in the JSON file. The rules for heights are in `src/domain/levels/level-map.ts`, `decks.js` keeps the former names for the scripts that are not converted yet.

Pictures below the ground: a view in `tests/browser/views.json` gets there with `walk`, the corners of the way down.

## Quality levels and speed

`src/app/quality/levels.ts` is the only place that defines the levels good, medium and low (`LEVELS`): resolution, shadows, distances of fine parts, tiles and trees, number of people and cars. All other files read the chosen level from `DETAIL` and do not ask whether the device is a phone. A PC starts with good, a phone with low. The info window holds the switch, the choice is kept in the browser. `?qualitaet=gut`, `mittel` or `niedrig` in the address sets a level for a test.

At good and medium nothing changes by itself. At low, `src/app/quality/pixel-control.ts` measures the time per picture. If the device cannot keep up, it lowers the resolution and the distance of fine parts step by step (`LOW_STEPS`), and returns to the nicer picture if that does not help.

The scene does not recompute positions by itself (`S.matrixAutoUpdate = false`). Parts built with `put` and `box` are fixed: after moving such an instanced mesh, call `updateMatrix()` and set `matrixWorldNeedsUpdate = true`. Figures are only computed while visible (`batchCrowd`).
