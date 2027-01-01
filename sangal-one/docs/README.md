# SANGAL ONE

Open-world browser game: explore St. Gallen freely on foot and by car, today (2026) and around 1908, in the heyday of the embroidery industry.

Status: **Draft** (the current version is live, the extension awaits approval)

## Overview

```mermaid
flowchart LR
	Player(["Player<br/>[Person]"])
	Game["SANGAL ONE<br/>[Software system]"]
	Geo["swisstopo, OpenStreetMap<br/>[External system]"]
	Archive["Wikimedia Commons, e-rara<br/>[External system]"]

	Player -->|"plays in the browser"| Game
	Geo -->|"terrain, buildings, streets"| Game
	Archive -->|"old maps and photos"| Game
```

| Element | Responsibility |
|---|---|
| Player | Explores the city on a PC or phone. |
| SANGAL ONE | Shows the city in two eras and controls the character, car, map and places. |
| swisstopo, OpenStreetMap | Provide the geodata for 2026. It is prepared once and not queried during play. |
| Wikimedia Commons, e-rara | Provide maps and photos for 1908. They are also prepared once. |

## Further documentation

- [Plan](plan/plan.md): approach, sources and stages.
- [Software Requirements Specification](software-requirements-specification.md): what the game must do.
- [Software Architecture Specification](software-architecture-specification.md): how the game is built.
