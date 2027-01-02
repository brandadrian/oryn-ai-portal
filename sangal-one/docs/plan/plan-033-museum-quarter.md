# Plan 033: Museum quarter

Status: requirement [FR-136](../software-requirements-specification.md#proposed-fr-136) **Confirmed** by Adrian on 2 January 2027 with all stages.

| Stage | Spec | Content | Status |
|---|---|---|---|
| 1 Sample | FR-136 #1 | West front of the Kulturmuseum with steps and terrace | Built, not yet seen by Adrian |
| 2 | FR-136 #1, #2 | Other fronts of the Kulturmuseum, Voliere and pond | Built, not yet seen by Adrian |
| 3 | FR-136 #3, #4 | Stadtpark and Kunstmuseum | Built, not yet seen by Adrian |
| 4 | FR-136 #5, #6 | Theatre with forecourt, Tonhalle | Built, not yet seen by Adrian. Tonhalle unchanged, see below |
| 5 | FR-136 #7, #8 | Kantonsschule, Museumstrasse and the way to the Olma | Partly built: plinth and bands of the Kantonsschule, parking bays. Open: portal, annexe of 1964 |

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

## Stages 2 to 5

| Test | How | Result |
|---|---|---|
| Furniture of the park, footbridge | Unit test `park-furniture.test.ts` | Passed |
| Look | Views `voliere`, `stadtpark brunnen`, `stadtpark garten`, `kunstmuseum park` and `theater vorplatz` in `views.json` | Not tested yet |
| Speed and memory | `tools/test.sh speed` and `memory` on the Mac or PC | Not tested yet |

Read from the aerial photo (© swisstopo): dormers of the Kulturmuseum, outline of the pond garden, island, rocks, jets and footbridge, round fountain with its bed, curved terrace, glass gable of the Kunstmuseum, oval garden, round places, benches, gravel and young trees before the theatre, planted roofs of the theatre, parking bays. From texts: columns on the east side of the Kulturmuseum (inventory), small canopy of the theatre towards the Tonhalle ([city](https://map.stadt.sg.ch/stadtplan/pdf/adlib/1698_Museumstrasse%2024.PDF)).

The survey left the middle of the park side of the Kunstmuseum open, one could look through the building. It is closed now.

Not verified, because the picture archive refused the requests and no other free photo was found: number and shape of the columns on the east side, walls and windows of the Voliere, colours of the flowers, height and size of the canopy, heights of the jets, lamps and hedges. FR-136 #9 (three photos or plans per building) is therefore **not fulfilled** for any building here. The comparison of the Tonhalle with photos was not repeated: canopy, steps and grooves were there already.

Not built: fountain on the theatre forecourt (its place is not visible), extension of the theatre as a part of its own, covered terrace of the Tonhalle, portal and annexe of the Kantonsschule, Gallus fountain in the closed courtyard. Works of art are plain blocks.
