# Plan 030: Berit Sitterstadion as in reality (FR-132)

Status: **Built**, browser tests on a Mac or PC still open. Confirmed by Adrian on 2 January 2027 after the pictures of the sample. Branch `berit-sitterstadion` ([FR-132](../software-requirements-specification.md#proposed-fr-132)).

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-132 points 1 to 7 | **Sample:** name, lettering, terrace with shops at street level, girders, solar roof, square, advertising column, furniture hall, building in the west. `world/places/stadium/`, `content/2027/stadium.json` | Opus, terrain and measured buildings | None | Built, look confirmed |
| FR-132 points 8 to 10 | Steel footbridges, lanes and arrows, motorway, halls in the south, car parks, way to the station, trees, north side, building in the west on columns | Opus | None | Built |
| FR-132 points 11, 12 | Speed, memory, 1910 | Opus | None | Measured headless, real devices open |

The four footbridges are drawn by hand in `world/places/stadium/footbridges.ts`. They are no longer in `content/2027/bridges.json`, and `tools/build_decks.py` leaves them out.

## Results of the sample

| Test | How | Result |
|---|---|---|
| FR-132 points 2 to 7 | Pictures before and after from four viewpoints, compared with photos and the aerial photo | Passed, Adrian confirmed the look on 2 January 2027 |
| FR-132 point 3 | Walked by script in the built game: stair, terrace, gate to the pitch, along the shops, one footbridge. Glass, railing and stands stop the player | Passed |
| Levels and deck of the terrace | Unit test `stadium-terrace` | Passed |
| FR-132 point 11 | Draw calls in a headless browser at 1280 x 720: about 10 more than before from the same view (94 instead of 84 at the furniture hall) | Real devices and the groups `speed` and `memory`: not tested yet |
| Browser tests `start`, `hotspots`, `play`, `pictures`, `stadium`, `loading` | On the Mac or PC | Not run yet |

## Results of the rest

| Test | How | Result |
|---|---|---|
| FR-132 point 8 | Walked by script in the built game: all four bridges from the stair to the terrace, the two over the motorway also down again. The edges of those two stop the player. Unit test `stadium-surroundings` for all four | Passed. Way down and edges of the two over Zürcher Strasse: unit test only for the level and the stair |
| FR-132 point 9 | Lanes, arrows, slip roads, halls, car parks and trees compared with the aerial photo | Passed. The underpass of Appenzeller Strasse has closed ends, no passage |
| FR-132 point 10 | North front compared with three photos of July 2026, the building in the west and the arcade with one photo each | North front passed. Entrances: no second photo found, so only the columns are changed |
| FR-132 point 11 | Headless browser: 59 to 245 draw calls per view at 1280 x 720. Memory of the phone at the stadium 741 MB, 751 MB before this work | Passed headless. Groups `speed` and `memory` on real devices: not run yet |
| FR-132 point 12 | No photo in the repository, no logo. Unit tests of the years | Passed |
| `npm run check` | Types, lint, 1104 unit tests, build | Passed on 2 January 2027 |
| Browser tests `start`, `loading`, `hotspots`, `play`, `stadium`, `pictures`, `speed`, `memory` | On the Mac or PC | Not run yet |
