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
| `districts.ts`, `district-build.ts`, `decks.ts`, `water.ts` in `src/app/parts/city/` | Connect the files above with the running game |
| `src/ui/map/`, connected in `src/app/parts/ui/citymap.ts` | Large map with zoom, jumping into a district |
| `src/world/places/` | One folder per hand-built place, connected in `src/app/parts/city/places/` |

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

**One house:** add an entry under `houses` in the content file of its quarter, for example `src/content/2027/centre.json`. The key is the OpenStreetMap id. Colours, floors, shop names and hidden houses are explained in `src/content/schemas/district-houses.ts`. A hidden house makes room for a hand-built one, its footprint stays an obstacle.

**A hand-built place:** see the [guide](guides/place.md). Its drawing function runs every time the tile is loaded. What it adds to the batch or the group of the tile is removed together with the tile.

**Hotspots and texts:** `src/content/2027/hotspots.json` holds the list of hotspots, see the [guide](guides/hotspot.md). `data/2027/place-texts.json` holds the texts `[name, x, z, text]` that appear within 38 m.

**Test address:** `#x,z,angle` starts at a place.

## Traffic and buses

`src/domain/traffic/district-*.ts` builds the lanes around the player from the streets of the loaded tiles, in small steps. Streets with a bus line are open to buses even if they are narrow. Living streets such as Bahnhofplatz are open to buses only. Lanes on bridges carry `deck: true`, vehicles placed there start at `deckTop`.

`src/content/2027/buses.json` holds lines, termini and stops. `src/app/transit/` and `src/world/vehicles/bus-fit.ts` write line, destination and plates on the buses, move the joints, let buses stop, and handle riding along. `passenger` is the bus the player rides in, or null. A bus that cannot follow its line shows `Umleitung`. Liveries and paints of cars are in `src/content/2027/road-vehicles.json`, trains in `src/content/2027/rail.json`.

## Bridges and underpasses

`tools/build_decks.py` joins the ways flagged as bridge, gives them heights and writes `src/content/2027/bridges.json` (run it after `build_city.py`). `src/domain/city/bridge.ts` works out the shape, `src/world/city/bridges/` draws it.

`ground(x, z)` stays the height of the terrain. `levelY` is the height of the feet or wheels, `levelOn` the bridge or underpass under them (null on the ground). `feet()` gives the height of the player. `levelPick(x, z, from)` gives the height of the surface reached from the height `from`, `deckTop(x, z)` the topmost one. Vehicles carry their height in `ve.y`; set it to `deckTop(x, z)` when placing one on a bridge, otherwise the ground applies.

The schema `src/content/schemas/bridges.ts` explains the fields of a bridge, lengths are in metres. Styles: `arch`, `stone`, `viaduct`, `truss`, left out for plain concrete.

Underpasses: `src/content/2027/underpasses.json` holds rooms, ways, openings, beams, furniture, shops and guide lines, the schema beside it explains the fields. `src/domain/underpass/` turns this into surfaces and obstacles and finds the gaps in the walls, `src/world/places/underpass/` draws it. Another underpass is one more entry in the JSON file. The rules for heights are in `src/domain/levels/level-map.ts`, `src/app/parts/city/decks.ts` connects them with the game.

Pictures below the ground: a view in `tests/browser/views.json` gets there with `walk`, the corners of the way down.

## Quality levels and speed

`src/app/quality/levels.ts` is the only place that defines the levels good, medium and low (`LEVELS`): resolution, shadows, distances of fine parts, tiles and trees, number of people and cars. All other files read the chosen level from `DETAIL` and do not ask whether the device is a phone. A PC starts with good, a phone with low. The info window holds the switch, the choice is kept in the browser. `?qualitaet=gut`, `mittel` or `niedrig` in the address sets a level for a test.

At good and medium nothing changes by itself. At low, `src/app/quality/pixel-control.ts` measures the time per picture. If the device cannot keep up, it lowers the resolution and the distance of fine parts step by step (`LOW_STEPS`), and returns to the nicer picture if that does not help.

The scene does not recompute positions by itself (`S.matrixAutoUpdate = false`). Parts built with `put` and `box` are fixed: after moving such an instanced mesh, call `updateMatrix()` and set `matrixWorldNeedsUpdate = true`. Figures are only computed while visible (`batchCrowd`).
