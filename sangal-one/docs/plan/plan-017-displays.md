# Plan 017: Displays, signs and posters

Status: **In progress**. [FR-105](../software-requirements-specification.md#proposed-fr-105) confirmed by Adrian on 2 January 2027. Each part starts with a sample, shown in the preview only until Adrian has confirmed its look.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-105 A, sample | **1** Live board at Marktplatz Bohl and at the Appenzeller Bahn stop at the station | Sonnet | – | In progress |
| FR-105 A, rest | **2** The other stops with a board | Sonnet | – | Waits for the sample |
| FR-105 B | **3** One style for map, tasks, hints and buttons | Sonnet | – | Waits until phone, loading screen and start texts are in plan-005 |
| FR-105 C | **4** Posters | Sonnet | Poster texts, checked | Planned |

## Found while planning

The only trains that run in the game are those of the Appenzeller Bahn. The SBB, Thurbo and SOB trains at the station stand still, so their boards have no real trains to show. They keep the fixed times until Adrian decides otherwise.

Buses only exist near the player, so a board would often list none. Therefore each line has a timetable (`headwaySeconds` in `buses.json`), and shortly before a departure a spare bus is put on its line out of sight. The board says «jetzt» only for a bus that stands at the stop or pulls in. If there is no spare bus or no hidden place, the departure drops off the board 20 seconds after it was due. This is weaker than point A2 of FR-105.

## Tests of part C, sample

One column and the two panels of the stop at Marktplatz Bohl, with three invented posters. The posters are content (`posters.json`), a new one follows the [guide](../guides/poster.md).

| Test | How | Result |
|---|---|---|
| FR-105 C2 | All pictures are drawn from our own shapes, no photo, logo or real advertisement | Fulfilled |
| FR-105 C3 | Unit tests `posters`: a new poster and a new column are accepted as content, mistakes are named | Passed |
| FR-105 C1 look | Pictures of the column and the stop, PC size, software rendering | Adrian looks at the sample |
| FR-105 C4 frame rate and memory | Groups `speed` and `memory` on the Mac and the PC | Not tested yet |

## Part C, rest

Fourteen posters. They hang on two columns (Bohl, Neumarkt), in 25 panels at bus stops from St. Leonhard to St. Fiden, at the Olma, at the university and in St. Georgen, in the shelters at Blumenbergplatz, and in about every third window of ordinary shops. The panels stand at the edge of the pavement, calculated from the measured streets, houses, trees and rails.

| Test | How | Result |
|---|---|---|
| FR-105 C1, at least twelve | Unit test `posters` counts them | Passed |
| FR-105 C1 look | Pictures, software rendering | Adrian looks at them and reads the texts |
| FR-105 C2 | All pictures are drawn from our own shapes | Fulfilled |
| FR-105 C4 | Groups `speed` and `memory` on the Mac and the PC. All posters share one texture, smaller on weak devices | Not tested yet |

## Tests of the sample

| Test | How | Result |
|---|---|---|
| FR-105 A2, A3 logic | Unit tests `departures` | Passed |
| Whole check | `npm run check` (types, lint, format, layers, 830 tests, build) | Passed |
| FR-105 A1, A3, A5 look | Pictures at Marktplatz Bohl and at the station, PC size, software rendering | Boards show live rows, Adrian compares the look |
| FR-105 A2 against the arriving bus | Adrian waits at a stop | Not tested yet |
| FR-105 A2, a listed bus arrives | `transit.spec` on the Mac, commit 3c5a2bb | Passed on PC and phone. «jetzt» without a bus was seen and fixed afterwards, to be run again |
| Phone, frame rate, memory, the other browser tests | `tools/test.sh` needs Docker with a graphics card | Not tested yet |
