# Plan 007: HSG Audimax and the management seminar

Status: **Draft**. Nothing is built before Adrian has confirmed the [proposed FR-073](../software-requirements-specification.md#proposed-fr-073) and [FR-074](../software-requirements-specification.md#proposed-fr-074) and this plan.

Adrian asked on 2 January 2027 for the university to be built as real as possible, with the mission in the auditorium, after the conversion of [plan-005](plan-005-code-structure.md) and after the mission «Probetraining im Espenmoos» of [plan-006](plan-006-missions.md). This plan replaces packages **2A** and **2B** of plan-006. The mission system (stage 1 of plan-006) is used, not built again.

Research, sizes, colours, photos and licences: [hsg-interior.md](../assets/sources/hsg-interior.md). This plan does not repeat the values, it points to the tables there.

## Goal

Whoever knows the HSG recognises the hall with the concrete stair, the foyer of the library building and the Audimax at first sight. The mission leads there and plays in the real rooms.

Not part of this plan: the upper floors of the main building, the Aula, the library itself, copies of art works.

## Order

```mermaid
flowchart LR
	P5["plan-005<br/>conversion done"] --> M["plan-006 stage 1<br/>mission system"]
	M --> E["Probetraining<br/>im Espenmoos"]
	E --> A["1 Content file<br/>of the rooms"]
	A --> B["2A Hall 01<br/>and passage"]
	A --> C["2B Foyer 09<br/>and Audimax"]
	A --> D["2C Beamer game"]
	B --> F["3 Mission and figures"]
	C --> F
	D --> F
	F --> T["4 Tests, Adrian plays"]
```

## Stages and packages

| Spec | Package | Size | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|---|
| FR-073 #8 | **1** Content file `src/content/2027/rooms/hsg.json` with all values of the source file, and its schema in `src/content/schemas/rooms.ts`: rooms, doors, walls, rows, colours, signs, placeholders | S | Sonnet writes the schema and one complete example | Fills in the remaining values from the tables of the source file | Planned |
| FR-073 #1–3, 6, 9 | **2A** Entrance hall 01 with stair, columns, info desk, cafeteria, and the passage with signs: `world/places/hsg/main-hall.ts` | M | Opus: first room with a stair | – | Planned |
| FR-073 #4–7, 9 | **2B** Foyer 09 and Audimax: rows built from the values (radius, pitch, rise, seat width), stage, lectern, screen, ceiling, inner windows: `world/places/hsg/audimax.ts` | M | Opus: rising rows and collisions | Colours and signs after the pattern of 2A | Planned |
| FR-074 #5 | **2C** Beamer game: cable, source, sharpness: `domain/mini-games/beamer.ts`, `ui/mini-games/beamer.ts` | M | Opus | Test cases after a pattern | Planned |
| FR-074 #1–4, 6–9, FR-073 #10 | **3** Mission content in `missions.json`, figures in the foyer and the hall, lines and voices, info menu | S | Sonnet | First JSON of the mission | Planned |

Packages 2A, 2B and 2C touch separate files and can run in parallel after stage 1.

## Values for the builder

All numbers come from [hsg-interior.md](../assets/sources/hsg-interior.md):

| Part | Table there |
|---|---|
| Hall 01 | «Main building 01: entrance hall» |
| Foyer 09 | «Library building 09: foyer and Avenue» |
| Audimax | «Audimax 09-010» and «Dimensions for the game» |
| Signs | «Signs» |
| Places of art, with placeholders | «Art in the buildings» |

The position of both doors and of the quarter circle is taken from the footprints of swissBUILDINGS3D that the game already loads. The axes of the main building are those of `campusAt` in `src/legacy/city/places/university.js`.

## Changes to the mission of plan-006

| Part | plan-006 | Now |
|---|---|---|
| Place | `lectureHall`, a free design behind a door of the main building | `lectureHall` keeps its id, name «Audimax», in the library building 09, reached through the main building |
| Arrives | After Pipo | After «Probetraining im Espenmoos» |
| Sales guy | In the hall | In the foyer in front of the door of the Audimax |
| Jakob and students | In the hall | In the foyer, then they sit down in the hall |
| Beamer | Cable, plug, source | Cable, source, sharpness |
| Lecturer | Unchanged: parody, only sentences of [QUELLEN.md](../assets/sources/QUELLEN.md), neutral voice | Unchanged |

New step in the mission, before `salesGuy`:

```json
{ "id": "toAudimax", "type": "goTo", "hint": "Gang dur d Halle is Audimax", "place": "audimaxDoor", "radius": 3 }
```

## Tests

| Test | How | Result |
|---|---|---|
| FR-073 | Both doors in and out, every wall and row walked along, seats counted, pictures next to P1, P7 and P8, art spots checked against the list, memory after ten visits | Not tested yet |
| FR-074 | Whole mission on PC and phone, every answer of the sales guy, beamer with mouse, touch and keys each with a wrong choice, every sentence of the lecturer compared with the list, reload after every step | Not tested yet |

**Done when** every test has a result and Adrian has played the mission in the preview.

## Open questions for Adrian

The three questions are in the [requirements](../software-requirements-specification.md#open-questions-for-fr-073-and-fr-074). In addition:

| # | Question | Proposal |
|---:|---|---|
| 1 | Can you take photos of the Audimax and the foyer, for example at a public event? | Yes, the list of spots is at the end of the source file. Until then the estimates apply |
