# Plan 036: Olma grounds on a normal day

Status: requirement [FR-138](../software-requirements-specification.md#proposed-fr-138) **Proposed**. Adrian allowed the sample on 2 January 2027, the other stages wait for his yes to its look.

| Stage | Spec | Content | Status |
|---|---|---|---|
| 1 Sample | FR-138 #1, #5 | St.Galler Kantonalbank Halle with its forecourt | Built, not yet seen by Adrian |
| 2 | FR-138 #2, #3 | Halls 2, 3, 4, 5 and 9 | After Adrian's yes |
| 3 | FR-138 #4 | Arena and Hall 7 | After stage 2 |
| 4 | FR-138 #5, #6 | Other forecourts, paths, trees, fences and signs | After stage 3 |

## Tests of the sample

| Test | How | Result |
|---|---|---|
| Shapes | Unit test `exhibition-hall.test.ts` | Passed |
| Look | View `kantonalbank-halle` in `views.json`, pictures before and after on the Mac or PC, Adrian compares | Not tested yet |
| Speed and memory | `tools/test.sh speed` and `memory` on the Mac or PC | Not tested yet |

No free photo of the outside was found. The hall follows the description of the architects and the aerial photo, see [olma.md](../assets/sources/olma.md#normal-day). Estimated: distance and width of the piers, height of the base, place of the doors and of the name. That the foyer lies along the north-west side is concluded from its area and the separate strip of the roof. A photo of the front is needed before stage 2 (FR-136 #9).
