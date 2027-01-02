# Plan 003: City details

Status: **In progress**, started on 2 January 2027. Current stage: 2.

Follows [plan-001](plan-001-st-gallen-2027.md), which built the whole city. Requirements: [Software Requirements Specification](../requirements/software-requirements-specification.md). Architecture: [Software Architecture Specification](../architecture/software-architecture-specification.md).

## Goal

The city looks richer where people know it, runs at full quality on a PC and smoothly on a phone, and the project is tidy: documentation, images and program are separated.

Not part of this plan: the Säntispark (see [ideas](../ideas/README.md)), 1910, missions, and the switch of the normal address to the measured city.

## Overview

```mermaid
flowchart LR
	S1["1 Spec and plan"] --> S2["2 Folder structure"] --> S3["3 Quality levels"]
	S3 --> J["4J Shopping streets"]
	S3 --> K["4K Grabenhalle, hospital, park"]
	S3 --> L["4L Stadium and Olma"]
	S3 --> M["4M Scooters and hotspots"]
	J --> S5["5 Merge and test"]
	K --> S5
	L --> S5
	M --> S5
```

Stage 2 runs alone, because it touches almost every file. Stage 3 comes before the places, so that every new place uses the levels from the start. The packages of stage 4 run in parallel.

Glimmer 1.5 is the local model (`tools/ask_local.py`). It gets small, checkable work. Claude checks every result before it is used.

## Stage 1: Spec and plan

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| all below | Requirements, plan, architecture, ideas | Structure, checks, plan | First draft of FR-040 to FR-045 | Done |

**Done when** Adrian has seen the plan and agrees with the format. Agreed on 2 January 2027.

## Stage 2: Folder structure

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [NFR-007](../requirements/software-requirements-specification.md#nfr-007) | Move documentation, sources, images and program into the [target structure](../architecture/software-architecture-specification.md#folders) | Opus: everything depends on the paths | – | In progress |

**Done when** the target structure is in place and the game is unchanged.

| Test | How | Result |
|---|---|---|
| NFR-007 | Every script is loaded, no broken link in the documents, pictures before and after are the same, both cities on PC and emulated phone | Fulfilled: no script errors, 60 frames per second in both cities, Klosterplatz identical, Marktplatz and station differ only by moving people and vehicles |

## Stage 3: Quality levels

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-040](../requirements/software-requirements-specification.md#fr-040), [NFR-001](../requirements/software-requirements-specification.md#nfr-001), [NFR-002](../requirements/software-requirements-specification.md#nfr-002) | `core/quality/levels.js` with all values, `core/quality/quality.js` for the level low, switch in `ui/info.js` | Opus: performance | – | Planned |

**Done when** a PC shows everything at good without automatic reduction, and a phone starts with low and can switch.

| Test | How | Result |
|---|---|---|
| FR-040 | Start on PC and emulated phone, switch, reload, slow processor at good | Not tested yet |
| NFR-001 | Frame rate at Marktplatz, station and while driving at good | Not tested yet |
| NFR-002 | The same with an emulated phone and a slowed processor at low | Not tested yet |

## Stage 4: Places, hotspots and scooters

Files are below `src/js/`. Each package only changes its own files.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-042](../requirements/software-requirements-specification.md#fr-042) | **J** Neumarkt, Multergasse, Marktplatz: `city/old-town/multergasse.js`, `city/old-town/market.js`, `city/places/neumarkt.js` | Opus: facades from photos | Assigns shops to houses, market stalls and benches from an exact description | Planned |
| [FR-043](../requirements/software-requirements-specification.md#fr-043) | **K** Grabenhalle, Kantonsspital, Stadtpark: `city/places/grabenhalle.js`, `hospital.js`, `city-park.js` | Opus: buildings. Sonnet: park | Park furniture, info texts | Planned |
| [FR-044](../requirements/software-requirements-specification.md#fr-044), [FR-045](../requirements/software-requirements-specification.md#fr-045) | **L** Stadium and Olma with surroundings: `city/places/stadium.js`, `olma.js` | Opus | Flags, fences, info texts | Planned |
| [FR-041](../requirements/software-requirements-specification.md#fr-041), [FR-038](../requirements/software-requirements-specification.md#fr-038) | **M** Scooters and hotspots: `traffic/scooters.js`, `ui/place-info.js`, `ui/guide.js` | Opus: riding. Sonnet: rest | Scooter model, hotspot list, info texts | Planned |

**Done when** each place is recognisable next to a free photo and the frame rates of stage 3 are kept. The names of real shops stay as they are until O-03 is decided.

| Test | How | Result |
|---|---|---|
| FR-038 | The list mainly holds sights, every jump lands on a walkable spot with the sight in view | Not tested yet |
| FR-041 | Rent a scooter, ride it, leave it, at several places, on PC and emulated phone | Not tested yet |
| FR-042 | Walk through all three, compare with photos side by side | Not tested yet |
| FR-043 | The same, and walk all paths of the park | Not tested yet |
| FR-044 | Compare with photos and the aerial image, walk and drive around the stadium | Not tested yet |
| FR-045 | The same for the Olma grounds | Not tested yet |

## Stage 5: Merge and test

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [NFR-001](../requirements/software-requirements-specification.md#nfr-001) to [NFR-005](../requirements/software-requirements-specification.md#nfr-005) | Merge, regression, preview, sources | Opus | – | Planned |

**Done when** every test above has a result and the preview shows the merged state.

| Test | How | Result |
|---|---|---|
| NFR-001 to NFR-003 | Measure frame rates and start time again | Not tested yet |
| NFR-004 | Chrome on PC and emulated iPhone. Firefox, Safari and a real phone are checked by Adrian | Not tested yet |
| NFR-005 | Every photo looked at is listed in [reference photos](../assets/sources/photo-references.md) | Not tested yet |
