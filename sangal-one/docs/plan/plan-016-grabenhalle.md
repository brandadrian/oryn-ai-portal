# Plan 016: Grabenhalle alive outside

Status: requirement [FR-115](../software-requirements-specification.md#proposed-fr-115) **Confirmed** by Adrian on 2 January 2027.

| Stage | Content | Status |
|---|---|---|
| 1 Sample | Ten standing people at the entrance, murmur (FR-108), muffled music moved to the entrance | Confirmed by Adrian |
| 2 Numbers | 60 people on a PC, 25 on a phone, sitting and walking ones, on the streets' rules of [FR-111](../software-requirements-specification.md#fr-111) | Built, with rock music (#7); not seen by Adrian |
| 3 Looks | Outside after Adrian's photos and the [floor plan](../assets/sources/interiors.md#grabenhalle-unterer-graben-17) | Waits for photos |

## Tests of the sample

| Test | How | Result |
|---|---|---|
| FR-115 #2, groups | Unit test `standing-groups.test.ts` | passed |
| FR-115 #3, #4 | Browser groups `hotspots`, `sound`, Adrian looks and listens | Not tested yet |
| FR-115 #2, numbers | Unit test `grabenhalle-crowd.test.ts` with streets and houses | passed, trees and posts not counted |
| FR-115 #7 | Unit test `audio-rock.test.ts`, Adrian listens | unit test passed, not heard yet |
| FR-115 #5 | `tools/test.sh speed` on the PC | Not tested yet |
