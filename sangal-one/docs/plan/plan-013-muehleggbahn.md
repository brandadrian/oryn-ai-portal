# Plan 013: Ride the Mühleggbahn

Goal: [FR-109](../software-requirements-specification.md#proposed-fr-109). Facts and recordings: [muehleggbahn.md](../assets/sources/muehleggbahn.md).

## Sample first

Stage 1 is the sample: the ride from the valley station up. Adrian confirms the look in the preview, then stage 2.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-109 2, 3, 4 | Stage 1: get in at the valley station, cabin, tunnel, get out at the top (`domain/transit/funicular.ts`, `world/places/muehlegg/ride/`, `app/parts/traffic/funicular.ts`) | Sonnet | none | In progress, waits for the look |
| FR-109 1, 5, 7, 8 | Stage 2: walk into both stations, way back, call button, kiosk | Sonnet | none | Planned |
| FR-109 9 | Stage 3: recorded sounds, on top of [plan-011](plan-011-ambient-sounds.md) | Sonnet | none | Planned |

Open in stage 1: the player gets in near the hall without walking into it. The doors use the generated door sound, the ride is silent. The car comes back to the valley once the player is 60 m from the upper station. The car has not yet been compared with a photo (FR-109 6).

| Test | How | Result |
|---|---|---|
| FR-109 4 | `tests/unit/funicular.test.ts` | Fulfilled |
| FR-109 2, 4 | `tools/test.sh transit` | Not tested yet |
| FR-109 3 | Adrian rides in the preview | Not tested yet |
| FR-109 10 | `tools/test.sh pictures`, `speed`, `memory`, `years` | Not tested yet |
