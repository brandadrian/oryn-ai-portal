# plan-010: Nicer details with pictures and models

Status: **Confirmed** by Adrian on 2 January 2027, together with [FR-089](../software-requirements-specification.md#proposed-fr-089) and [ADR 0021](../adr/0021-models-with-picture-textures.md).

Starts after the conversion of [plan-005](plan-005-code-structure.md), the mission «Probetraining im Espenmoos», the phone at the bottom right and the faster first load. Adrian moved it before [plan-007](plan-007-hsg-audimax.md) on 2 January 2027. It builds the shapes for [plan-009](https://github.com/brandadrian/oryn-ai-portal/pull/39), which is adjusted to this.

## Sample first

Stage 1 (new light and people on the Marktplatz) and stage 2 (MAN standard bus). Stage 3 starts with one surface of each kind on the Marktplatz, stage 4 with the small things there, stage 7 with one train. Adrian confirms the look in the preview ([rule](README.md#sample-first)).

## Pictures or real shape

| Done with pictures | Needs real shape |
|---|---|
| Paint, red stripe, door lines, lettering, grilles, vents, roof covers, clothes, faces | Outline and rounded front, see-through glass, seats and handrails, wheels and wheel arches, current collectors, arms, legs, hair |

## Budgets (estimates, to be measured on the samples)

| Thing | Near | Far | Picture |
|---|---|---|---|
| Bus | 30 000 triangles with interior | 3 000 | 2048 px on good, 1024 px on medium and low |
| Person | 12 000 triangles, about 12 figures on good, 6 on medium, 0 on low | today's figure | 1024 px shared by all |

## Stages

| Stage | Spec | Package and files | Claude | Glimmer 1.5 | Time (estimate) | Status |
|---|---|---|---|---|---|---|
| 1 Sample square | FR-089 1, 5, 7, 8 | **1A** Loader and catalogue: `world/models/`, `content/2027/models.json`, its schema | Opus: structure | None | 1-2 h | Planned |
| 1 Sample square | FR-089 3, 6, 9 | **1B** Light and colours: `src/app/parts/core/renderer.ts`, `src/app/quality/levels.ts` | Opus: changes every surface | None | 1-2 h | Planned |
| 1 Sample square | FR-089 4, 10 | **1C** A few new people on one square (Marktplatz): `tools/models/`, `public/assets/models/2027/`, `world/people/` | Opus: skeleton and performance | None | 4-6 h | Planned |
| 2 Bus sample | FR-089 1, FR-087 | MAN standard bus, connected in `src/app/parts/traffic/vehicles.ts` | Opus: shape | None | 2-4 h | In review: model, glass, interior, wheels and doors built. Speed and memory not measured on a real device |

| 1 Sample square | FR-089 1, 5, 7, 8 | **1A** Loader and catalogue: `world/models/`, `content/2027/models.json`, its schema | Opus: structure | None | 1-2 h | Done, waits for Adrian's look |
| 1 Sample square | FR-089 3, 6, 9 | **1B** Light and colours: `content/2027/daylight.json`, `world/rendering/daylight.ts` | Opus: changes every surface | None | 1-2 h | Done, waits for Adrian's look |
| 1 Sample square | FR-089 4, 10 | **1C** A few new people on one square (Marktplatz): `tools/models/`, `public/assets/models/2027/`, `world/people/` | Opus: skeleton and performance | None | 4-6 h | Done, waits for Adrian's look |
| 2 Bus sample | FR-089 1, FR-087 | MAN standard bus, connected in `src/app/parts/traffic/vehicles.ts` | Opus: shape | None | 2-4 h | Planned |
| 3 Surfaces | FR-089 11, 13 | Grain of asphalt and slabs, leaf crowns: `world/city/`. Streets with kerbs and rounded bends near the player: `domain/city/street-strips.ts`, places with their own ground in `content/2027/district-streets.json`. Richer grass with blades nearby (FR-106), parked cars in bays, stone walls. Glass and paint are not part of it | Opus: performance | None | 2-4 h | Sample in preview, waiting for Adrian |
| 4 Small things | FR-089 12 | Wires, masts, stop signs, kerbs, rails, positions from content files, first on the sample square | Sonnet: described parts | Entries for signs | 3-5 h | Sample on Marktplatz and Bohl, waits for Adrian |
| 5 People everywhere | FR-089 4, 10 | All near figures, far figures stay in `crowd-batch.ts` | Opus: performance | Looks as entries | 2-4 h | Planned |
| 6 Buses | FR-087 | Trolleybuses and PostAuto, replaces `world/vehicles/bus-*.ts` | Opus: joints | Entries for further looks | 3-5 h | In review: four kinds built as models and connected, with the MAN sample. Station scenery buses not converted. Speed and memory not measured on a real device |
| 7 Trains | FR-088 | `world/vehicles/train-*.ts`, `world/places/station/rolling-stock.ts` | Opus: four shapes | None | 4-6 h | Planned |
| 8 Guide | FR-089 2 | `docs/guides/adding-a-model.md` with template and example, checks in `tools/content-check.ts` | Sonnet: described part | Tried with one new look | 1 h | Planned |

Order, set by Adrian on 2 January 2027: 1A first. Then public transport (stage 2) and the light (1B) run at the same time, neither waits for the other, and what is ready first is shown first. The people (1C) follow. Every stage ends with the speed and memory test (FR-089 13). After stage 1 Adrian compares and decides whether the rest follows.

## Photos Adrian can take

Per bus type: left side, right side, front and back, straight on, from far with zoom, in overcast light, without people in front. Number plates are removed before a photo is used. The original photos are not committed, only the pictures made from them.

## Tests

| Test | How | Result |
|---|---|---|
| FR-089 1, 2 | Add a second bus look with the guide, break an entry | Not tested yet |
| FR-089 3 | Pictures of six places before and after, Adrian compares | Not tested yet |
| FR-089 4 | Watch passers-by near and far | Pictures with software rendering, `models.spec` passes; Adrian's look is open |
| FR-089 5 | Remove a model file, measure the folder and the start | Removed files: simple figures stay (`models.spec`). Folder 1.9 MB. Start time not measured. Later the folder grew to 17.0 MB; since the vehicles are packed (`tools/models/pack.py`) it is 6.2 MB, and `tests/unit/model-files.test.ts` fails above 8 MB |
| FR-089 6 | `tools/test.sh speed` and `memory` on PC and phone | Vehicles on the phone take about 55 MB less by calculation: lettering at half size without a kept canvas (32 MB with at most four trains and four buses), pictures of buses and trains 512 wide (16 MB), number plates at half size (7 MB). Not measured on a device yet |
| FR-089 7, 8 | Review of the source list, `tools/test.sh years` | Not tested yet |
| FR-089 9, 10 | Pictures of the sample square and of the six places, Adrian compares | Not tested yet |
| FR-089 11 | Pictures from close and far next to own photos | Point 11: pictures before and after made on 2 January 2027 (software graphics), Adrian compares. |
| FR-089 11 | Pictures from close and far next to own photos | Pictures before and after made on 2 January 2027 (software graphics), Adrian compares. |
| FR-089 12 | Pictures of the sample square before and after, places from the map data | Sample: `npm run check` without errors, pictures made. Adrian has not compared yet. Wires, masts, rails and kerbs at the stops were already in the game |
| FR-089 13 | `tools/test.sh speed` and `memory` after each stage | Stage 3: types, lint, unit tests and build pass. Draw calls and triangles stay within the limits at the pictured places. Frame rate and memory not tested yet |

## Stage 4: how to add small things

One entry in `src/content/<year>/street-things.json`: `kind` (`bench`, `litter-bin`, `bollard`, `post-box`, `stop-sign`), `at` (metres east and south), `turn` (radians) and `from`. No program code is needed ([NFR-014](../software-requirements-specification.md#nfr-014)). All things that look the same are one instanced mesh.

Open before the whole city: a tool that writes the entries from the map data, and one mesh per district tile instead of one for the whole city.
