# Plan 030: Berit Sitterstadion as in reality (FR-132)

Status: **Confirmed** by Adrian on 2 January 2027 after the pictures of the sample. The rest is being built on the branch `berit-sitterstadion` ([FR-132](../software-requirements-specification.md#proposed-fr-132)).

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-132 points 1 to 7 | **Sample:** name, lettering, terrace with shops at street level, girders, solar roof, square, advertising column, furniture hall, building in the west. `world/places/stadium/`, `content/2027/stadium.json` | Opus, terrain and measured buildings | None | Built, look confirmed |
| FR-132 points 8 to 10 | Steel footbridges, lanes and arrows, motorway, halls in the south, car parks, way to the station, trees, north side and entrances | Opus | None | In progress |
| FR-132 points 11, 12 | Speed, memory, 1910 | Opus | None | Planned |

The heights of one footbridge over Zürcher Strasse are corrected by hand in `content/2027/bridges.json`, because it now ends on the terrace. `tools/build_decks.py` would write the old heights again.

## Results of the sample

| Test | How | Result |
|---|---|---|
| FR-132 points 2 to 7 | Pictures before and after from four viewpoints, compared with photos and the aerial photo | Passed, Adrian confirmed the look on 2 January 2027 |
| FR-132 point 3 | Walked by script in the built game: stair, terrace, gate to the pitch, along the shops, one footbridge. Glass, railing and stands stop the player | Passed |
| Levels and deck of the terrace | Unit test `stadium-terrace` | Passed |
| FR-132 point 11 | Draw calls in a headless browser at 1280 x 720: about 10 more than before from the same view (94 instead of 84 at the furniture hall) | Real devices and the groups `speed` and `memory`: not tested yet |
| Browser tests `start`, `hotspots`, `play`, `pictures`, `stadium`, `loading` | On the Mac or PC | Not run yet |
