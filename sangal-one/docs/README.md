# SANGAL ONE

Open-world browser game: explore St. Gallen freely on foot and by car, today (2027) and in 1910, in the heyday of the embroidery industry.

Status: **In progress**. The whole city (plan-001) is in review, details of the city ([plan-003](plan/plan-003-city-details.md)) are being built.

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
| swisstopo, OpenStreetMap | Provide the geodata for 2027. It is prepared once and not queried during play. |
| Wikimedia Commons, e-rara | Provide maps and photos for 1910. They are also prepared once. |

## Further documentation

The project is spec-driven: a requirement comes first, then the plan, the implementation and a test for each requirement. See [how we work](plan/README.md#how-we-work).

- [Requirements](software-requirements-specification.md): what the game must do.
- [Characters](characters.md): who the figures are, how they look, sound and behave, per year. New figures follow the [guide](guides/adding-a-character.md).
- [Architecture](software-architecture-specification.md): how the game is built, with [decisions](adr/README.md) and [districts](districts.md).
- [Plans](plan/README.md): order of work, packages and test results.
- [Ideas](ideas/README.md): wishes without a plan.
- [Findings about the local model](glimmer-findings.md): what Glimmer 1.5 is good for, with measured uses.
- [Sources and licences](assets/sources/QUELLEN.md), [reference photos](assets/sources/photo-references.md).
