# plan-023: Signposts and street names

Status: **In progress**. Requirement [FR-126](../software-requirements-specification.md#proposed-fr-126), confirmed by Adrian on 2 January 2027.

## Stages

| Stage | What | Status |
|---|---|---|
| 1 Sample | Three walkers' posts at Marktplatz and Bohl, one bridge of signs on Rosenbergstrasse, seven name plates in the old town, Grüningerplatz with its explanation plate | Built, waits for Adrian |
| 2 Names | Plates in the whole city: in the old town from `tools/build_street_names.py` (entries with `auto`), in the districts worked out in the game from the ways and walls of each tile (`domain/city/street-plates.ts`), on a post where no wall is near. Phones get none, their memory is full | Built, waits for Adrian |
| 3 Roads | Road signs at the important junctions, with the motorway and local destinations | Planned |
| 4 Walkers | Posts at the guide posts of OpenStreetMap and on the ways out of the old town | Planned |

## How to add a sign

One entry in `src/content/2027/signs.json`. For a post run `python3 tools/build_signs.py` afterwards: it finds the way to every destination and writes the point to which the arrow points.

## Tests

Stage 2: `tests/unit/street-plates.test.ts` passes. Pictures of Marktgasse, Spisergasse, Höhenweg, Waldaustrasse looked at, about 400 to 950 draw calls. Frame rate and memory not measured.

| Requirement | Test | Result |
|---|---|---|
| FR-126 1 | Drive to the bridge of signs | Sample built on Rosenbergstrasse westbound before St. Leonhard-Strasse. The lanes there carry the destinations of the photo in OpenStreetMap; the exact metre is an estimate |
| FR-126 2, 3 | `tests/unit/signs.test.ts`, Adrian follows routes | Unit tests pass. Not followed by Adrian yet |
| FR-126 4 | Comparison with the map | The three posts stand where posts stood before |
| FR-126 5 | Add one entry | Not tested by hand |
| FR-126 6 | `tools/test.sh speed` and `memory` | Not run |
| FR-126 7 | Test of the years | Only 2027 names `signs` |
