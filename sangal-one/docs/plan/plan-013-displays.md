# Plan 013: Displays, signs and posters

Status: **In progress**. [FR-105](../software-requirements-specification.md#proposed-fr-105) confirmed by Adrian on 2 January 2027. Each part starts with a sample, shown in the preview only until Adrian has confirmed its look.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-105 A, sample | **1** Live board at Marktplatz Bohl and at the Appenzeller Bahn stop at the station | Sonnet | – | In progress |
| FR-105 A, rest | **2** The other stops with a board | Sonnet | – | Waits for the sample |
| FR-105 B | **3** One style for map, tasks, hints and buttons | Sonnet | – | Waits until phone, loading screen and start texts are in plan-005 |
| FR-105 C | **4** Posters | Sonnet | Poster texts, checked | Planned |

## Found while planning

The only trains that run in the game are those of the Appenzeller Bahn. The SBB, Thurbo and SOB trains at the station stand still, so their boards have no real trains to show. They keep the fixed times until Adrian decides otherwise.

Buses only exist near the player, so a board often lists no bus or only one.

## Tests of the sample

| Test | How | Result |
|---|---|---|
| FR-105 A2, A3 logic | Unit tests `departures` | Passed |
| Whole check | `npm run check` (types, lint, format, layers, 825 tests, build) | Passed |
| FR-105 A1, A3, A5 look | Pictures at Marktplatz Bohl and at the station, PC size, software rendering | Boards show live rows, Adrian compares the look |
| FR-105 A2 against the arriving bus | Adrian waits at a stop | Not tested yet |
| Phone, frame rate, memory, the other browser tests | `tools/test.sh` needs Docker with a graphics card | Not tested yet |
