# Plan 034: Market crier, chestnut seller and Pipo's greeting

Status: **Confirmed** by Adrian on 2 January 2027 ([FR-137](../software-requirements-specification.md#proposed-fr-137)). Built the same day, waits for the browser tests and for Adrian to see and hear it (sample).

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-137](../software-requirements-specification.md#proposed-fr-137) points 1 to 3 | **1** Crier: content entry, call rules, stall, figure, three recordings | Sonnet | – | Done |
| [FR-137](../software-requirements-specification.md#proposed-fr-137) points 4 to 6 | **2** Chestnut stall with oven and seller, buying with E or the button, bag in the hand | Sonnet | – | Done |
| [FR-137](../software-requirements-specification.md#proposed-fr-137) points 7 to 9 | **3** Greeting at the start: wave near Pipo, else radio call with subtitle; also when the game is started again with R; the usual call waits 30 s | Sonnet | – | Done |

**Places** (metres of the game), each one value in `src/content/2027/market-callers.json`:

- Crier: `x` -112, `z` -158 on Marktplatz, beside the market stalls.
- Chestnut stall: `x` -516.4, `z` 135.5, facing 0.87, on the pavement between the main entrance and the glass cube. It was agreed with the station work ([FR-130](../software-requirements-specification.md)) as `x` -517, `z` 135 and moved 0.8 m to the front, because a footway of the map runs behind it. It is also the market stall at the entrance of FR-130 point 8, no second one is built.

Both places were only checked against the map data (no house there, distance to footways and rails). **Nobody has looked at them in the running game yet.**

The recordings were made with `tools/build_voices.py` on the Mac, without Docker. Speech recognition understands the chestnut call and the first Magenbrot call well, the other two calls and «mitenand» less well; Adrian's ear decides.

| Test | How | Result |
|---|---|---|
| FR-137 points 2, 3, 5, 6, 7, 9 (rules) | Unit tests `market-callers`, `street-people` | Passed |
| FR-137 point 10 (recordings there, licence) | Unit test `market-callers`, model cards: CC0 | Passed |
| Types, linter, format, folder rules, all 948 unit tests, build | `npm run check`, Node 22 | Passed |
| FR-137 points 1, 4, 11 (look and places) | Browser run, pictures, Adrian compares | Not tested yet |
| FR-137 points 6, 8 in the browser, on PC and phone | Browser tests | Not tested yet |
| FR-137 points 2, 3, 10 by ear | Adrian listens | Not tested yet |
