# Plan 017: Displays, signs and posters

Status: **In progress**. [FR-105](../software-requirements-specification.md#proposed-fr-105) confirmed by Adrian on 2 January 2027. Each part starts with a sample, shown in the preview only until Adrian has confirmed its look.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-105 A, sample | **1** Live board at Marktplatz Bohl and at the Appenzeller Bahn stop at the station | Sonnet | – | In progress |
| FR-105 A, rest | **2** The other stops with a board | Sonnet | – | Waits for the sample |
| FR-105 B | **3** One style for map, tasks, hints and buttons | Sonnet | – | Waits until phone, loading screen and start texts are in plan-005 |
| FR-105 C | **4** Posters | Sonnet | Poster texts, checked | Planned |

## More stops, part A

The plain orange displays under the four bus roofs at the station are now live boards. Each roof lists only the lines of its own kerbs (`kerbs` in `square.ts`). The boards with fixed texts at Poststrasse and at both Bleicheli stops are live too. A line that ends at a stop is not listed there. A bus that one board near the player lists is not taken away for another one.

| Test | How | Result |
|---|---|---|
| FR-105 A2, kerbs | Unit tests `departures` | Passed |
| FR-105 A1, A5 look | Pictures at the station and at Poststrasse, software rendering | Boards show lines, destinations and minutes of their kerb |
| A listed bus arrives, phone, frame rate | Groups `transit`, `pictures`, `traffic`, `speed`, `memory` on the Mac and the PC | Not tested yet |

Boards that stay fixed: those of the SBB at the platforms, in the arrival hall and in the underpasses, because those trains do not run.

## Found while planning

The only trains that run in the game are those of the Appenzeller Bahn. The SBB, Thurbo and SOB trains at the station stand still, so their boards have no real trains to show. They keep the fixed times until Adrian decides otherwise.

Buses only exist near the player, so a board would often list none. Therefore each line has a timetable (`headwaySeconds` in `buses.json`), and shortly before a departure a spare bus is put on its line out of sight. The board says «jetzt» only for a bus that stands at the stop or pulls in. If there is no spare bus or no hidden place, the departure drops off the board 20 seconds after it was due. This is weaker than point A2 of FR-105.

## Tests of the sample

| Test | How | Result |
|---|---|---|
| FR-105 A2, A3 logic | Unit tests `departures` | Passed |
| Whole check | `npm run check` (types, lint, format, layers, 830 tests, build) | Passed |
| FR-105 A1, A3, A5 look | Pictures at Marktplatz Bohl and at the station, PC size, software rendering | Boards show live rows, Adrian compares the look |
| FR-105 A2 against the arriving bus | Adrian waits at a stop | Not tested yet |
| FR-105 A2, a listed bus arrives | `transit.spec` on the Mac, commit 3c5a2bb | Passed on PC and phone. «jetzt» without a bus was seen and fixed afterwards, to be run again |
| Phone, frame rate, memory, the other browser tests | `tools/test.sh` needs Docker with a graphics card | Not tested yet |
