# Plan 001: St. Gallen 2027

Status: **In progress**, started on 1 January 2027. Stage 1 is implemented, stage 2 is next.

Requirements: [Software Requirements Specification](../software-requirements-specification.md). Architecture: [Software Architecture Specification](../software-architecture-specification.md). Next: [Plan 002](plan-002-st-gallen-1910.md).

## Goal

St. Gallen as it is today: old town, abbey district, Marktplatz, Bohl and railway station can be explored freely on foot and by car.

Not part of this plan: 1910 and switching between the eras. The structure is prepared for it, so that plan 002 mainly adds data.

## Sources

Checked on 1 January 2027. Nothing is downloaded before approval.

| Source | Used for | Licence | Assessment |
|---|---|---|---|
| [swissBUILDINGS3D 3.0](https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissbuildings3d_3_0), tile 1075-33, as of 2022, CityGML 62 MB | Buildings with roof shapes | swisstopo, free with attribution | **Main source** |
| [swissALTI3D](https://www.swisstopo.admin.ch/de/hoehenmodell-swissalti3d), 0.5 m grid, 2026 | Terrain | swisstopo, free with attribution | Main source |
| [SWISSIMAGE](https://www.swisstopo.admin.ch/de/orthobilder-swissimage-10-cm), 10 cm, 2025 | Ground, roof colours, trees | swisstopo, free with attribution | Main source |
| OpenStreetMap | Streets, names, shops, existing game data | ODbL | Main source |
| Our own photos | Facades of the most important buildings | Own material | First choice for facades |
| Wikimedia Commons | Further facades | Free licence, checked per image | Second choice, selection still open |
| [City map portal of St. Gallen](https://map.stadt.sg.ch/stadtplan/ext/?lang=de) with 3D view | Visual reference and checks | No open licence found | View only, copy nothing. Ask the city if needed |

swisstopo permits editing and commercial use, attribution is mandatory ([terms of use](https://www.swisstopo.admin.ch/de/nutzungsbedingungen-kostenlose-geodaten-und-geodienste)).
Google Street View and similar services are not copied.

The building data is from 2022. Newer buildings in the area are identified with the aerial images of 2025 and OpenStreetMap and added.
Marktplatz and Bohl are shown in their present form: according to the [city](https://www.stadt.sg.ch/home/raum-umwelt/staedtische-projekte/neugestaltung-marktplatz--bohl-und-blumenmarkt.html), the start of the planned redesign has been postponed indefinitely.

## Style

Adrian's screenshot and GTA set the direction: realistic proportions, lively streets, free movement, calm dark controls.
Characters, icons, map, texts, music and the layout of the displays are designed independently and not taken from an existing game.
Embroidery is the game's own signature: the map and menus use fine lace patterns.

## What makes it feel like an open world

Kept deliberately simple, five points decided by Adrian:

| # | Point | Requirements | Stage |
|---:|---|---|---:|
| 1 | Camera behind the character | FR-021 | 1 |
| 2 | Enter any vehicle, three types | FR-005, FR-022 | 3 |
| 3 | Lively streets with traffic and reacting pedestrians | FR-017, FR-023, FR-024 | 5 |
| 4 | Good driving feel with engine sound and radio | FR-025 to FR-027 | 3, radio in 5 |
| 5 | Simple deliveries, for example bratwurst from Bohl to the railway station | FR-020 | 6 |

## Stages

| # | Stage | Requirements | Done when |
|---:|---|---|---|
| 1 | **New controls:** remove punching and dodging, hop with the space bar, jump to a place by clicking the map, camera behind the character | FR-001 to FR-004, FR-006 to FR-009, FR-013, FR-014, FR-021 | The current city runs live with the new controls, on PC and phone |
| 2 | **Collect material:** download geodata and photos, select music and sounds, record source and licence per file | NFR-005 | Everything needed is stored in order in the project, gaps are named |
| 3 | **Test area:** Marktplatz and Bohl with new terrain, buildings and facades, plus parked vehicles to enter and drive | FR-004, FR-005, FR-015, FR-022, FR-025, FR-026, NFR-001, NFR-002, NFR-006 | Adrian assesses look and driving feel before the whole area is built |
| 4 | **Whole area:** terrain, buildings, streets and trees | FR-010 (2027), FR-004, NFR-003 | The whole area can be walked and driven |
| 5 | **Lively streets:** traffic, pedestrians, horn, car radio | FR-017, FR-023, FR-024, FR-027 | Traffic and pedestrians move through the whole area and react to the player |
| 6 | **Deliveries and polish:** delivery missions, shops, place information, performance on phones | FR-016, FR-018, FR-020, NFR-001 to NFR-004, NFR-008 | All "Shall" requirements for 2027 are met |

NFR-007 applies to every stage. Stage 3 is the most important checkpoint.

## Risks

| Risk | Response |
|---|---|
| Free photos do not cover enough facades | Adrian photographs the most important buildings, the others get matching facade types |
| The whole area is too heavy for phones | Load it in tiles, simplify distant buildings |
| Brand logos in the current game | Clarify before stage 3, see O-03 in the requirements |
| Traffic gets stuck or costs too much performance | Only simulate vehicles near the player, remove stuck vehicles out of sight |
| No suitable free music | Start with few pieces and record the licence of each one |
