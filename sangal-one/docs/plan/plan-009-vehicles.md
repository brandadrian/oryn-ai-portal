# plan-009: Buses and trains as in reality

Status: Confirmed by Adrian on 2 January 2027, starts after the conversion of rail, bus and station.

Adrian decided on 2 January 2027 ([FR-089, ADR 0021](https://github.com/brandadrian/oryn-ai-portal/pull/41)): shapes are GLB models made by Blender scripts, details are pictures, the first bus is the MAN standard bus. The shapes are built in the stages of plan-010 in the same pull request, which also sets the order of work: light and people come first, the buses after them. This plan keeps what is not a shape and starts with the buses.

Requirements: [FR-087](../software-requirements-specification.md#proposed-fr-087) and [FR-088](../software-requirements-specification.md#proposed-fr-088). Starts after the conversion of rail, bus and station in [plan-005](plan-005-code-structure.md). Types and photos: [vehicles-2027.md](../assets/sources/vehicles-2027.md).

## Sample first

The MAN standard bus, built as stage 2 of [plan-010](plan-010-models-and-pictures.md). The seat view is shown in this bus first. Adrian confirms the look in the preview ([rule](README.md#sample-first)).

## Shapes, built in plan-010

| Spec | Stage of plan-010 |
|---|---|
| FR-087 points 1, 3, 4, 5 for the MAN standard bus | 2, bus sample |
| FR-087 points 1 to 7 for trolleybuses and PostAuto | 6, buses |
| FR-088 points 1 to 7 | 7, trains |

## Packages of this plan

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-087 points 9, 10 | Boarding only while standing, seat view | Sonnet: clear controls | None | Planned |
| FR-087 points 1 to 7 | Buses that wait on the station square: `world/places/station/buses.ts`, `world/vehicles/standing-buses.ts` | Opus | None | Built, not yet tested in the game |
| FR-087 points 5, 7; FR-088 point 2; FR-122 | The new people on the seats: `tools/models/seated_people.py`, `world/people/seated-people.ts`, clearer glass in cars and trains | Opus | None | Built, not yet tested in the game |
| FR-088 points 3 to 8 | FV-Dosto, Thurbo GTW 2/8 and SOB Traverso at the station: `tools/models/trains.py`, `app/parts/city/places/station-trains.ts` | Opus | None | Built, not yet tested in the game |
| FR-088 points 1, 2, 8 | Stadler Tango: `tools/models/trains.py`, `world/vehicles/tango-model.ts` | Opus | None | Built, not yet tested in the game |
| FR-088 point 9 | Seat view in the Appenzeller Bahn | Sonnet: as in the bus | None | Planned |

## Tests

| Test | How | Result |
|---|---|---|
| FR-087 | Pictures next to the photos, `tools/test.sh speed` and `memory` on PC and phone | Not tested yet |
| FR-088 | Pictures next to the photos, walk the platforms, `tools/test.sh speed` and `memory` | Not tested yet |
