# Plan 032: Lived-in facades

Status: requirement [FR-134](../software-requirements-specification.md#proposed-fr-134) **Confirmed** by Adrian on 2 January 2027.

| Stage | Content | Model | Status |
|---|---|---|---|
| 1 Sample | North side of Marktplatz, number 24 to Ryser Optik | Opus: first look, measured walls, limits | Built |
| 2 City | Plastered houses of the building kit in the old town and, near the player, in the districts | Opus, together with the phone limits | Built |

Adrian released stage 2 on 2 January 2027 before he had seen pictures of the running game.

## How it works

- `content/2027/facades.json`: `houses` says per house of the row what it gets, by row of windows. `city` holds the shares for all other houses.
- Plaster and stains are two painted pictures that lie as thin see-through faces over the walls (`world/building-kit/weather.ts`). Lit windows are joined faces too. In the old town that makes three more draw calls in total, in the districts up to three per quarter of a tile nearby.
- Flower boxes of the city are one shared body, drawn only nearby like the window frames.
- At Marktplatz the measured walls stand up to 4 cm before or behind the fronts drawn by hand, so the faces follow the measured wall (`domain/city/wall-profile.ts`).
- Every wall has its own random numbers for this. Windows, colours and shutters of the houses stay as they were.
- Quality «Niedrig» (phone) loads none of the new pictures. The row at Marktplatz gets shutters, boxes and plain warm light there, the rest of the city nothing.

Counted with the real data of the old town, without the game: 3,626 walls with plaster, 26,622 stains and streaks, 4,143 lit windows, 3,024 flower boxes. The joined faces take about 7 MB each in the main memory and on the graphics card.

Left out: gables above the eave and round oriels stay smooth. Stone, brick and glass get no plaster. Houses described by hand get no flower boxes. Shutters are not added in the city, because the building kit already has them. Banks, Tibits, Neumarkt and other places with their own drawing are not touched.

## Tests

| Test | How | Result |
|---|---|---|
| FR-134 #3, #5, #6 | Unit tests `front-finish.test.ts`, `city-weathering.test.ts` and `content.test.ts` | passed |
| FR-134 #1, #2, #4 | Browser group `pictures`, view `marktplatz fassaden`, before and after; Adrian looks | Not tested yet |
| FR-134 #8, no new pictures on a phone | Unit tests | passed |
| FR-134 #8, limits | `tools/test.sh speed` and `memory` | Not tested yet |
| Nothing else broken | Browser groups `hotspots` (66) and `start` (4) on the Mac, with the sample only (289a809) | passed, not repeated for the city |
