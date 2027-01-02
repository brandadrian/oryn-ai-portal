# Plan 012: Frame rate control

Status: **Confirmed** by Adrian on 2 January 2027 ([FR-101](../software-requirements-specification.md#proposed-fr-101)). Built the same day.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-101](../software-requirements-specification.md#proposed-fr-101) | **1** Limit in the game loop, counter, controls in the settings, view in bus and train by time | Sonnet | – | Done |

While a limit below 60 is set, the level «niedrig» does not adapt its picture size in either direction.

| Test | How | Result |
|---|---|---|
| FR-101 points 2 to 6 | Unit tests: `frame-rate`, `game-loop` | Passed |
| FR-101 points 1, 3, 4, 8 | `menus.spec` on PC and phone, software rendering, year 2027 | Passed |
| FR-101 point 5 on a real screen | Adrian tries it | Not tested yet |
| FR-101 points 8 (1910) and 9 | `tools/test.sh speed` needs a graphics card | Not tested yet |
