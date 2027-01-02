# SANGAL ONE Software Architecture Specification

Status: **Draft**. This document describes the planned structure. The current state is described in the [README of the project folder](../../README.md).

Containers and runtime flow of the system as C4 level 2. Overview: [README](../README.md). Requirements: [Software Requirements Specification](../requirements/software-requirements-specification.md).

## Containers

```mermaid
flowchart LR
	Sources["swisstopo, City of St. Gallen,<br/>OpenStreetMap, Commons, e-rara"]
	subgraph System["SANGAL ONE"]
		Pipeline["Data preparation<br/>[Python, runs only during development]"]
		Material[("Raw material<br/>[Files, not served]")]
		World[("Game world<br/>[glTF, JSON, WebP]")]
		Web["Web server<br/>[nginx]"]
		Client["Game<br/>[JavaScript, Three.js]"]
	end
	Gateway["oryn-gateway<br/>[Traefik]"]
	Player(["Player"])

	Sources -->|"one-time download"| Material
	Material -->|"is read by"| Pipeline
	Pipeline -->|"writes tiles per era"| World
	World -->|"is served by"| Web
	Web -->|"HTTP"| Gateway
	Gateway -->|"HTTPS"| Client
	Player -->|"plays"| Client
```

| Container | Responsibility |
|---|---|
| Data preparation | Crops the geodata, reads the buildings from the old city map and creates tiles for both eras. |
| Raw material | Original maps, photos and geodata. Large files are not stored in Git but downloaded by a script. |
| Game world | Finished tiles with terrain, buildings, streets, collision and places, separated into `2027` and `1910`. |
| Web server | Serves the game and the game world as static files. |
| Game | Shows the city, processes input, loads tiles, switches the era and simulates traffic, pedestrians and deliveries near the player. |

## Folders

```
sangal-one/
├── README.md
├── docker-compose.yml
├── docs/
│   ├── requirements/    Software Requirements Specification
│   ├── architecture/    this document, decisions (ADR), districts
│   ├── plan/            implementation plans
│   ├── ideas/           ideas without a plan
│   └── assets/
│       ├── sources/     sources and licences (QUELLEN.md), reference photos
│       └── images/      screenshots
├── tools/               data preparation and preview
├── material/            raw material, not in Git
└── src/                 served
    ├── index.html
    ├── css/
    ├── assets/images/   textures, generated
    ├── data/            2027, later 1910
    ├── versionen/       older versions as single files
    └── js/
        ├── vendor/      three.js
        ├── core/        start, renderer, main loop, mesh merging
        │   └── quality/ levels (good, medium, low) and adaptation of the level low
        ├── city/        terrain, districts, facades, streets, trees, water, bridges
        │   ├── old-town/  houses by street, abbey, market
        │   └── places/    station, stadium, Olma, hospital, churches and other places built by hand
        ├── people/      player, pedestrians, reactions
        ├── traffic/     vehicles, traffic, buses, scooters
        ├── audio/       sounds, radio
        └── ui/          input, touch, camera, map, hotspots, info, settings
```

Order of work: [plan-003](../plan/plan-003-city-details.md).

**Quality levels:** `core/quality/` defines all values of the three levels, for example viewing distances, shadows, resolution and number of pedestrians. All other files read them from there and do not ask themselves whether the device is a phone. The switch belongs to `ui/`. A new level takes effect after a short reload at the same place, because textures and shadows are created at the start.

## Decisions

Reasons and alternatives are recorded as [architecture decisions](decisions/README.md), for example why the game uses [Three.js](decisions/0001-three-js-as-the-3d-library.md) and [TypeScript](decisions/0002-strict-typescript-es-modules-and-vite.md).

## Code rules

Decided by Adrian on 2 January 2027 ([NFR-009](../requirements/software-requirements-specification.md#nfr-009)). They apply to all new code. Existing code follows in [plan-005](../plan/plan-005-code-structure.md), which also defines the folders and the allowed dependencies.

**Three layers.** Each layer only knows the ones to its left:

| | Data | Logic | User interface |
|---|---|---|---|
| Holds | Shops, signs, colours, lines, sizes, positions, timetables, sources | Rules, movement, loading, sound, drawing of the 3D world | Menus, buttons, bubbles, map, keys and touch |
| Place | `src/data/`, JSON with named fields | `src/js/` by domain | `src/js/ui/`, `src/css/` |
| Does not contain | Functions | Texts, colours of a single shop, HTML | Rules of the game |

```json
{
  "name": "Brezelkönig",
  "signColor": "#f4efe4",
  "textColor": "#a8232e",
  "interior": "bakery"
}
```

**Clean code**
- Names are English words that say what something is: `distanceToPlayer`, not `D`. Short names only for `x`, `y`, `z` and loop counters. Comments are English too and explain why, not what.
- A function has one task and fits on a screen. A file has one subject.
- Numbers with a meaning are named constants with their unit, for example `WALK_SPEED_MPS`, or belong to the data.
- Nothing is written twice. Shared helpers exist once: figures, questions to the player, bubbles, distance to the player.
- No dead code, no commented code, no unused files.
- One statement per line, formatted by one tool with the same settings for all files.
- Each file shares as few names as possible with the others.

**Checks:** syntax check of all scripts, comparison of pictures before and after a change, a script that compares converted data with the original. The local model gets the same rules in its description.

## Principles

- **One coordinate system:** All data uses LV95, shifted to a common origin. The player therefore stays at the same place when switching the era.
- **Same code, different data:** An era consists of data and settings. There is no second game logic for 1910.
- **Generated first, by hand second:** All houses are created from measured shapes and the facade kit. Important buildings replace the generated version with their own module.
- **Repeat instead of copy:** Windows, shutters, lights and trees are drawn as instances of a few parts.
- **Tiles:** Only the player's surroundings are loaded. Distant buildings are simplified.
- **Only simulate nearby:** Traffic and pedestrians are only calculated around the player. They follow the street network from OpenStreetMap.
- **Everything from our own server:** External sources are only used during data preparation.

## From the old city map to buildings

```mermaid
flowchart LR
	Scan["Scan of the old map"] --> Align["Align to LV95<br/>with surviving buildings"]
	Align --> Detect["Detect red and<br/>brown areas"]
	Detect --> Compare{"Does a building<br/>from 2027 match?"}
	Compare -->|"yes"| Reuse["Reuse the shape of 2027"]
	Compare -->|"no"| Build["Create building from<br/>footprint and facade type"]
	Reuse --> Review["Check with photos,<br/>key buildings by hand"]
	Build --> Review
```

## Runtime flow

Jumping via the map and switching the era work the same way. Only the era of the loaded tiles differs.

```mermaid
sequenceDiagram
	actor Player
	participant Client as Game
	participant Web as Web server

	Player->>Client: Clicks on the map or switches the era
	Client->>Client: Determine destination in world coordinates
	Client->>Web: Load tiles at the destination
	alt loading fails
		Client->>Player: Show message, character stays at the current place
	else loaded
		Client->>Client: Find the nearest walkable spot
		Client->>Player: Show character at the destination
	end
	loop During play
		Client->>Web: Load surrounding tiles
	end
```
