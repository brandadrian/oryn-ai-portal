# Plan 033: Museum quarter

Status: requirement [FR-136](../software-requirements-specification.md#proposed-fr-136) **Confirmed** by Adrian on 2 January 2027 with all stages.

| Stage | Spec | Content | Status |
|---|---|---|---|
| 1 Sample | FR-136 #1 | West front of the Kulturmuseum with steps and terrace | Built, not yet seen by Adrian |
| 2 | FR-136 #1, #2 | Other fronts of the Kulturmuseum, Voliere and pond | Planned |
| 3 | FR-136 #3, #4 | Stadtpark and Kunstmuseum | After stage 2 |
| 4 | FR-136 #5, #6 | Theatre with forecourt, Tonhalle | After stage 3 |
| 5 | FR-136 #7, #8 | Kantonsschule, Museumstrasse and the way to the Olma | After stage 4 |

## Tests of the sample

| Test | How | Result |
|---|---|---|
| Shapes, stairs that can be walked | Unit test `culture-museum.test.ts` | Passed |
| Look | View `kulturmuseum` in `views.json`, pictures before and after on the Mac or PC, Adrian compares | Not tested yet |
| Speed and memory | `tools/test.sh speed` and `memory` on the Mac or PC | Not tested yet |

The front follows one photo of October 2022 and the aerial photo, both listed in [museum-quarter.md](../assets/sources/museum-quarter.md). Two more photos are to be compared before stage 2 (FR-136 #9). Heights of terrace and floor are estimated from the photo. The exhibition banners are left out. The other walls are plain until stage 2.

Memory: the phone limit of [NFR-011](../software-requirements-specification.md#nfr-011) is nearly used up. All stages use existing surfaces. The names of the landmarks share one picture that is as large as the four former ones together.

## Fault found on the Mac

On 2 January 2027 the stairs of the Kulturmuseum could not be walked up. The building stands on two tiles, its front lies west of x = 455 in the neighbouring one. The stairs were only entered in the tile that draws the museum, but the game asks the tile below the feet. `obstacles.ts` now adds stairs and walls to every tile that they touch. The unit test `walk-to-landmarks.test.ts` walks from the pavement to the columns on seven lines, tile by tile like the game.
