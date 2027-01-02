# Plan 018: Continue after a reload

Status: **Confirmed** by Adrian on 2 January 2027 ([FR-120](../software-requirements-specification.md#proposed-fr-120)). Built the same day, browser tests open.

Based on the branch of the loading screen (`sangal-loading-screen`).

| Spec | Package | Status |
|---|---|---|
| [FR-120](../software-requirements-specification.md#proposed-fr-120) | **1** The session memory keeps the place also when the player reloads, one place per year, exact journey back | Done |

To do when merged with the Mühleggbahn ride (FR-109): the place must not be kept while riding, that is `starting || game.passenger || parts.funicular.riding` in `app/parts/ui/start.ts`.

Limits: on a bridge, footbridge or stand the player goes on at the ground nearby.

| Test | How | Result |
|---|---|---|
| FR-120 points 2, 3, 5, 7 | Unit tests: `session-memory`, `area`, `far-travel` | Passed (`npm run check`, 836 tests) |
| FR-120 points 1, 3, 5 | `session.spec` on PC and phone | Not run yet |
| FR-120 point 4 (scooter, bike, bus, train) | By hand | Not tested yet |
| FR-120 point 6 | By hand: address with a place, key R | Not tested yet |
