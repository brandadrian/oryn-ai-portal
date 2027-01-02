# Plan 028: station as in reality

Requirement: [FR-130](../software-requirements-specification.md#proposed-fr-130), confirmed by Adrian on 2 January 2027. Platform 1 is the sample. Stages 2 to 4 start after Adrian has confirmed its look.

Model for all stages: Opus, because the platforms change the ground that people walk on. Glimmer 1.5 has no part in stage 1.

## Stage 1: platform 1 (sample)

| Spec | Package | Status |
|---|---|---|
| FR-130 1 | Raised platform with slope, edge, wall, ribs for the blind and asphalt (`platform-slab.ts`, `platform-slab-view.ts`, `platform-pictures.ts`) | Built |
| FR-130 2 | Steel columns of the hall and of platform 1, roof of boards on beams with joists, gutter and lamps (`steel-column.ts`, `first-platform-roof.ts`) | Built |
| FR-130 5 | Benches, bins, ticket machines, posters, sector letters and loudspeakers as content `platformThings` (`platform-things.ts`) | Built, railings come with stage 3 |
| FR-130 6 | 12 waiting people on a PC, 5 on a phone, content `waiting` (`waiting.ts`, `waiting-groups.ts`, `suitcase.ts`) | Built |

The heights of the platform in `station.json` (`slabs`) follow the real terrain: each line is place along the tracks, foot of the slope and top. The ground there goes up and down by 0.6 m, so the top is a smooth line above it.

Builds on the lively places of [plan-022](plan-022-lively-places.md) and on the corrected signs.

Decided on the way, open to change:

- The order A to F of the sector letters is assumed, the photos only show that the letters exist.
- Places of benches, bins and machines are invented, only their kind comes from photos.
- The white ribs lie between the columns and the edge, because the columns of the game stand close to the edge.

| Test | How | Result |
|---|---|---|
| FR-130 1, 11 | `station-platform.test.ts`: above the real ground everywhere, walked on where it is drawn, stairs stay open | Passed |
| FR-130 5, 13 | `station-platform.test.ts`: signs are not mirrored; content check | Passed |
| FR-130 6 | `station-platform.test.ts`: numbers, distance, behind the white ribs | Passed |
| FR-130 1, 2, 5 | Separate picture of the platform without the rest of the city, before and after | Looked at |
| FR-130 1 to 6 | Picture in the game, Adrian compares | Not tested yet |
| FR-130 12 | `tools/test.sh speed` and `memory` at the station. In the separate picture the drawn objects grew from 28 to 39 over all tiles | Not tested yet |

## Next stages

| Stage | Parts of FR-130 | Status |
|---|---|---|
| 2 | The other platforms in the same way, train hall (3), tracks and signals (4) | Planned, after the look of stage 1 |
| 3 | Underpass and stairs with railings (7), Bahnhofplatz (8) | Planned |
| 4 | Station building and Hauptpost (9), Rathaus and glass cube (10) | Planned |
