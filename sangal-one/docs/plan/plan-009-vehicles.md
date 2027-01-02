# plan-009: Buses and trains as in reality

Status: Confirmed by Adrian on 2 January 2027, starts after the conversion of rail, bus and station.

Still open: whether vehicles are loaded as GLB models or drawn in the program. Adrian decides this in a separate plan. It changes the files named in the packages below, not the requirements.

Requirements: [FR-087](../software-requirements-specification.md#proposed-fr-087) and [FR-088](../software-requirements-specification.md#proposed-fr-088). Starts after the conversion of rail, bus and station in [plan-005](plan-005-code-structure.md). Types and photos: [vehicles-2027.md](../assets/sources/vehicles-2027.md).

## Stage 1: buses

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-087 points 1 to 4, 6 | Bodies, glass, lights, wheels, collectors in `world/vehicles/bus-*.ts` | Opus: shapes | None | Planned |
| FR-087 points 9, 10 | Boarding only while standing, seat view | Sonnet: clear controls | None | Planned |
| FR-087 points 5, 7 | Interior and simpler form per quality level | Opus: performance | None | Planned |

## Stage 2: trains

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-088 points 1, 2 | Appenzeller Bahn in `world/vehicles/train-*.ts` | Opus: shapes | None | Planned |
| FR-088 point 9 | Seat view in the Appenzeller Bahn | Sonnet: as in the bus | None | Planned |
| FR-088 points 3 to 7 | FV-Dosto, GTW and Traverso at the station | Opus: three new shapes | None | Planned |

## Tests

| Test | How | Result |
|---|---|---|
| FR-087 | Pictures next to the photos, `tools/test.sh speed` and `memory` on PC and phone | Not tested yet |
| FR-088 | Pictures next to the photos, walk the platforms, `tools/test.sh speed` and `memory` | Not tested yet |
