# Plan 015: Ride the Mühleggbahn

Goal: [FR-109](../software-requirements-specification.md#proposed-fr-109). Facts and recordings: [muehleggbahn.md](../assets/sources/muehleggbahn.md).

## Sample first

Stage 1 is the sample: the ride from the valley station up. Adrian confirms the look in the preview, then stage 2.

| Spec | Package | Claude | Status |
|---|---|---|---|
| FR-109 2, 3, 4 | Stage 1: get in at the valley station, cabin, tunnel, get out at the top (`domain/transit/funicular.ts`, `world/places/muehlegg/ride/`, `app/parts/traffic/funicular.ts`) | Sonnet | Done, live |
| FR-109 4, 5, 7, 8 | Stage 2: way back, call button (12 s), display at both stations, Kiosk Georg (`app/parts/people/glace.ts`, shared with the Milchhüsli) | Opus | Built |
| FR-109 9 | Stage 3: rolling, drive, signal and doors, generated in the browser (`audio/funicular-sound.ts`) | Opus | Built, recordings open |
| FR-109 1 | Stage 4: walk into both stations. Hall and stairs up to the car in the valley, hall with the track at the top (`walkways` in `content/2027/muehlegg.json`, `domain/levels/walkways.ts`, `world/places/muehlegg/stairs.ts`, `world/places/south/car-pit.ts`) | Opus | Built |

The player gets in, calls the car and gets out inside the stations. The way from the hall to the car and the inside of both stations are invented, no photo of them was available.

Open: no recording of a funicular is in the repository, so all sounds are generated. Recordings replace them as soon as Adrian has made or downloaded some ([list](../assets/sources/muehleggbahn.md#recordings-adrian-can-make-with-the-phone)). The car has not yet been compared with a photo (FR-109 6).

| Test | How | Result |
|---|---|---|
| FR-109 1 | `tests/unit/walkways.test.ts` walks both ways on the measured ground, `tools/test.sh transit`, Adrian walks in | Unit test fulfilled. Walked in and looked at in a cloud browser, `transit` not run yet |
| FR-109 4 | `tests/unit/funicular.test.ts` | Fulfilled |
| FR-109 2, 4, 5 | `tests/unit/funicular.test.ts`, `tools/test.sh transit` | Unit tests fulfilled, browser test of the way back not run yet |
| FR-109 7, 8 | `tools/test.sh glace` | Not tested yet |
| FR-109 9 | Adrian listens | Not tested yet |
| FR-109 3 | Adrian rides in the preview | Not tested yet |
| FR-109 10 | `tools/test.sh pictures`, `speed`, `memory`, `years` | Not tested yet |
