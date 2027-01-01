# SANGAL ONE Software Architecture Specification

Status: **Draft**. Beschrieben ist der geplante Aufbau. Den heutigen Stand beschreibt das [README im Projektordner](../README.md).

Containers and runtime flow of the system as C4 level 2. Overview: [README](README.md). Requirements: [Software Requirements Specification](software-requirements-specification.md).

## Containers

```mermaid
flowchart LR
	Sources["swisstopo, OpenStreetMap,<br/>Commons, e-rara"]
	subgraph System["SANGAL ONE"]
		Pipeline["Datenaufbereitung<br/>[Python, läuft nur bei der Entwicklung]"]
		Material[("Rohmaterial<br/>[Dateien, nicht ausgeliefert]")]
		World[("Spielwelt<br/>[glTF, JSON, WebP]")]
		Web["Webserver<br/>[nginx]"]
		Client["Spiel<br/>[JavaScript, Three.js]"]
	end
	Gateway["oryn-gateway<br/>[Traefik]"]
	Player(["Spieler"])

	Sources -->|"Download, einmalig"| Material
	Material -->|"liest"| Pipeline
	Pipeline -->|"schreibt Kacheln je Epoche"| World
	World -->|"wird ausgeliefert von"| Web
	Web -->|"HTTP"| Gateway
	Gateway -->|"HTTPS"| Client
	Player -->|"spielt"| Client
```

| Container | Responsibility |
|---|---|
| Datenaufbereitung | Schneidet die Geodaten zu, liest die Gebäude aus dem Plan von 1899, erzeugt Kacheln für beide Epochen. |
| Rohmaterial | Originale Pläne, Fotos und Geodaten. Grosse Dateien kommen nicht ins Git, sondern werden per Skript geladen. |
| Spielwelt | Fertige Kacheln mit Gelände, Gebäuden, Strassen, Kollision und Orten, getrennt nach `2026` und `1908`. |
| Webserver | Liefert Spiel und Spielwelt als statische Dateien aus. |
| Spiel | Zeigt die Stadt, verarbeitet Eingaben, lädt Kacheln nach und wechselt die Epoche. |

## Ordner

```
sangal-one/
├── docker-compose.yml
├── docs/                Plan, Anforderungen, Architektur
├── src/                 wird ausgeliefert, bisher html/
│   ├── index.html
│   ├── css/
│   ├── js/              core, world, player, ui als ES-Module
│   ├── data/            common, 2026, 1908
│   └── assets/          img, models, audio, je mit common, 2026, 1908
├── tools/               Datenaufbereitung
├── material/            Rohmaterial 2026, 1908 und Pläne
└── QUELLEN.md           Quelle und Lizenz je Datei
```

## Grundsätze

- **Ein Koordinatensystem:** Alle Daten liegen in LV95, verschoben auf einen gemeinsamen Nullpunkt. Deshalb bleibt der Spieler beim Epochenwechsel am gleichen Ort.
- **Gleicher Code, andere Daten:** Eine Epoche besteht aus Daten und Einstellungen. Es gibt keine zweite Spiellogik für 1908.
- **Kacheln:** Geladen wird nur die Umgebung des Spielers. Ferne Gebäude sind vereinfacht.
- **Alles vom eigenen Server:** Externe Quellen werden nur bei der Aufbereitung benutzt.

## Aus dem Plan von 1899 werden Gebäude

```mermaid
flowchart LR
	Scan["Scan 1899"] --> Align["Auf LV95 ausrichten<br/>mit erhaltenen Bauten"]
	Align --> Detect["Rote und braune<br/>Flächen erkennen"]
	Detect --> Compare{"Passt ein Haus<br/>von 2026?"}
	Compare -->|"ja"| Reuse["Form von 2026 übernehmen"]
	Compare -->|"nein"| Build["Haus aus Grundriss<br/>und Fassadentyp bauen"]
	Reuse --> Review["Mit Fotos prüfen,<br/>wichtige Häuser von Hand"]
	Build --> Review
```

## Runtime flow

Sprung über die Karte und Epochenwechsel laufen gleich ab. Nur die Epoche der geladenen Kacheln unterscheidet sich.

```mermaid
sequenceDiagram
	actor Player as Spieler
	participant Client as Spiel
	participant Web as Webserver

	Player->>Client: Klickt auf die Karte oder wechselt die Epoche
	Client->>Client: Ziel in Weltkoordinaten bestimmen
	Client->>Web: Kacheln am Ziel laden
	alt Laden schlägt fehl
		Client->>Player: Meldung zeigen, Figur bleibt am bisherigen Ort
	else geladen
		Client->>Client: Nächste begehbare Stelle suchen
		Client->>Player: Figur am Ziel zeigen
	end
	loop Während des Spiels
		Client->>Web: Umliegende Kacheln nachladen
	end
```
