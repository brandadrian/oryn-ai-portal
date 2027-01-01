# SANGAL ONE

Open-World-Spiel im Browser: St. Gallen frei zu Fuss und mit dem Auto erkunden, heute (2026) und um 1908 zur Blütezeit der Stickerei.

Status: **Draft** (die heutige Fassung ist live, der Ausbau wartet auf Freigabe)

## Overview

```mermaid
flowchart LR
	Player(["Spieler<br/>[Person]"])
	Game["SANGAL ONE<br/>[Software system]"]
	Geo["swisstopo, OpenStreetMap<br/>[External system]"]
	Archive["Wikimedia Commons, e-rara<br/>[External system]"]

	Player -->|"spielt im Browser"| Game
	Geo -->|"Gelände, Gebäude, Strassen"| Game
	Archive -->|"alte Pläne und Fotos"| Game
```

| Element | Responsibility |
|---|---|
| Spieler | Erkundet die Stadt am PC oder Handy. |
| SANGAL ONE | Zeigt die Stadt in zwei Epochen und steuert Figur, Auto, Karte und Orte. |
| swisstopo, OpenStreetMap | Liefern die Geodaten für 2026. Sie werden einmalig aufbereitet, nicht im Spiel abgefragt. |
| Wikimedia Commons, e-rara | Liefern Pläne und Fotos für 1908. Sie werden ebenfalls einmalig aufbereitet. |

## Further documentation

- [Plan](plan.md): Vorgehen, Quellen und Etappen.
- [Software Requirements Specification](software-requirements-specification.md): was das Spiel können muss.
- [Software Architecture Specification](software-architecture-specification.md): wie das Spiel gebaut wird.
