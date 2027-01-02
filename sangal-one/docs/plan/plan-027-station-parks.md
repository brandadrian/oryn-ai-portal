# Plan 027: Small parks at the station

Requirement: [FR-129](../software-requirements-specification.md#proposed-fr-129). Based on the preview branch `preview-next-5`. Time estimates are estimates.

## Stage 1: sample Bahnhofpärkli

Goal: one park is complete with fountain, sound, benches, people and ice cream. Done when it can be seen in pictures before and after. Estimate: 2 to 3 hours.

| Spec | Package | Claude | Local model | Status |
|---|---|---|---|---|
| FR-129 1, 3, 9 | Content `src/content/2027/station-parks.json` and the parts in `src/world/places/station-parks/`: gravel, block fountain with moving water, high flower beds, striding figure | Opus | none | Done |
| FR-129 2 | The fountain sound of the game also plays at the fountains of the parks (`src/app/parts/audio/sound.ts`) | Opus | none | Done |
| FR-129 4 | Benches with a fixed place and direction for the people (`src/domain/people/place-crowd.ts`), the last bench stays empty | Opus | none | Done |
| FR-129 5 | Stand «Glace am Brunne», the sale is the one of the Milchhüsli (`src/app/parts/people/glace.ts`) | Opus | none | Done |

## Stage 2: Kornhausplatz and Leonhardspärkli

Goal: the other two places have the same. Depends on stage 1. Estimate: 1 to 2 hours.

| Spec | Package | Claude | Local model | Status |
|---|---|---|---|---|
| FR-129 1 | Kornhausplatz: water runs down the folds of the Lämmlerbrunnen that is drawn already, and stands around its foot | Opus | none | Done |
| FR-129 1 | Leonhardspärkli: round fountain with the girl and her jug, four jets | Opus | none | Done |
| FR-129 4, 5 | People on the benches, one stand at each place | Opus | none | Done |
| FR-129 1, 3 | Compare the spots of fountain, figure, beds and benches with OpenStreetMap and photos, and move them | Opus | none | Planned |

## Tests

| Test | How | Result |
|---|---|---|
| FR-129 1, 3 | Pictures before and after from street level, next to photos | Pictures made with a software renderer. The comparison with photos is open. In the Bahnhofpärkli all spots, and in the Leonhardspärkli the size of the fountain, are chosen by eye |
| FR-129 2 | `tests/unit/station-parks.test.ts`, Adrian listens | Unit test passes, range 22 m. Listening is open |
| FR-129 4 | The same unit test counts seats and free benches for PC and phone | Fulfilled in the unit test, people on benches seen in the pictures |
| FR-129 5 | Browser test `glace` on PC or Mac, buy one at each stand | Not tested yet |
| FR-129 6 | Unit test for streets and distances, walk through all three | Unit test passes, walking through is open |
| FR-129 7 | Draw calls in the pictures, then `tools/test.sh speed` and `memory` on PC or Mac | PC: at most 761 in six checked views, phone picture size: at most 707, both with a software renderer. Frame rate and memory are not measured yet. The only new picture in memory is the name board of the stand, 512 x 64 |
| FR-129 8 | Review | Fulfilled: shapes and water are made for the game, the sound was there already |
| FR-129 9 | Content check in the unit tests | Fulfilled |
| FR-129 10 | Browser test `years` on PC or Mac | Not tested yet. The content and the setup belong to 2027 only |
