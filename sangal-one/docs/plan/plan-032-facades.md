# Plan 032: Lived-in facades

Status: requirement [FR-134](../software-requirements-specification.md#proposed-fr-134) **Confirmed** by Adrian on 2 January 2027.

| Stage | Content | Model | Status |
|---|---|---|---|
| 1 Sample | North side of Marktplatz, number 24 to Ryser Optik | Opus: first look, measured walls, limits | Built, not seen by Adrian |
| 2 Old town | The same look for the houses of the facade kit, by street | Sonnet, once the look is fixed | After Adrian has confirmed the sample |
| 3 Rest of the city | Houses outside the old town, where the limits allow it | Sonnet | After stage 2 |

## How the sample works

- `content/2027/facades.json` says per house: plaster, number of stains, share of windows with streaks and with light, shutters and flower boxes by row of windows.
- Plaster and stains are two painted pictures that lie as thin see-through faces over the walls. All ten houses share them, so they add two draw calls. Lit windows add one per cell of 85 m, at most three.
- The measured walls stand up to 4 cm before or behind the fronts drawn by hand, so the faces follow the measured wall (`domain/city/wall-profile.ts`).
- Each house has its own sequence of random numbers. No other house of the city changes.

Left out: the gables and round oriels stay smooth, and the stone fronts 20 and 18 and the concrete of number 4 get stains but no plaster.

## Tests of the sample

| Test | How | Result |
|---|---|---|
| FR-134 #3, #5, #6 | Unit tests `front-finish.test.ts` and `content.test.ts` | passed |
| FR-134 #1, #2, #4 | Browser group `pictures`, view `marktplatz fassaden`, before and after; Adrian looks | Not tested yet |
| FR-134 #8 | `tools/test.sh speed` and `memory` on the PC | Not tested yet |
| Nothing else broken | Browser groups `hotspots`, `start` | Not tested yet |
