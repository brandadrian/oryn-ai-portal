# Plan 001: St. Gallen 2027

Status: **In progress**, started on 1 January 2027. Stages 1 to 3 are done. Stages 4 (whole old town), 5 (life) and 7 to 9 (whole city) are implemented and wait for Adrian's review at `/?stadt=echt`. The test on a real phone is open. Place information (FR-018) appears near 89 known places. Brühlgasse, Löwengasse, Hechtgasse, Augustinergasse, Magnihalden and most of Spitalgasse have generated facades, because no free photos were found. Stage 6 is open. Stages 7 to 9 (from St. Fiden to Winkeln) were added at Adrian's request on 1 January 2027. See [Districts](../districts.md) and the state of stage 9 below. Stages 10 to 14 were added on 2 January 2027 at his request, stage 10 waits for his approval.

Requirements: [Software Requirements Specification](../software-requirements-specification.md). Architecture: [Software Architecture Specification](../software-architecture-specification.md). Next: [Plan 002](plan-002-st-gallen-1910.md).

## Goal

The old town of St. Gallen as it is today: every house at its real place, with its real height and roof shape, explored freely on foot and by vehicle.

**Area:** old town with abbey district, Marktplatz and Bohl, around 660 x 680 m (LV95 2745900 to 2746560, 1254000 to 1254680). Decided by Adrian on 1 January 2027: old town first.

**Extension (stages 7 to 9):** the city from St. Fiden in the east to Winkeln in the west, with Rosenberg, Rotmonten, Langgass-Heiligkreuz, St. Georgen, Riethüsli, Lachen and Bruggen. Around 8.3 x 4.7 km with about 10 550 buildings and 15 000 street and path segments in OpenStreetMap (box 47.400 to 47.442 N, 9.295 to 9.405 E, counted on 1 January 2027, including some buildings of neighbouring municipalities). The old town query gave 789 buildings. The exact border is set in stage 7 and must fully include St. Georgen, Rotmonten and the football stadium.

Not part of this plan: 1910 and switching between the eras. The structure is prepared for them, so that they mainly add data.

## Concept

| Decision | Reason |
|---|---|
| Runs directly in the browser with Three.js, no download and no account | Everyone can start playing immediately |
| Houses from measured data: real place, height and roof shape. 654 buildings in the old town, 579 of them with sloped roofs | The city feels real as soon as you walk through it |
| Facades are built from a kit of plaster, windows, shutters, oriels, balconies and shop fronts, not from photos | One consistent game style, and no photo rights needed |
| Generated houses everywhere, the important ones modelled by hand | Effort goes where people recognise the city |
| The world is cut into tiles and loaded around the player | Short loading time, room for further districts |
| Trees, street lights and fountains at their real position | Small things make a street recognisable |
| Simpler details on phones | The game stays playable on PC and phone |

## Sources

Checked on 1 January 2027. The building tile was downloaded once to check its quality and is not part of the project yet.

| Source | Used for | Licence | Assessment |
|---|---|---|---|
| [swissBUILDINGS3D 3.0](https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissbuildings3d_3_0), tile 1075-33, as of 2022, CityGML 62 MB | Buildings with roof shapes | swisstopo, free with attribution | **Main source**. Detail level LOD2, 654 buildings in the area |
| [swissALTI3D](https://www.swisstopo.admin.ch/de/hoehenmodell-swissalti3d), 0.5 m grid, 2026 | Terrain | swisstopo, free with attribution | Main source |
| [swissSURFACE3D](https://www.swisstopo.admin.ch/de/hoehenmodell-swisssurface3d), laser points, 2024 | Position and height of trees, check of roofs | swisstopo, free with attribution | Main source |
| [SWISSIMAGE](https://www.swisstopo.admin.ch/de/orthobilder-swissimage-10-cm), 10 cm, 2025 | Ground, roof colours, trees | swisstopo, free with attribution | Main source |
| OpenStreetMap | Streets, names, shops, existing game data | ODbL | Main source |
| Open data of the city: [street lights](https://daten.stadt.sg.ch/explore/dataset/offentliche-beleuchtung-stadt-stgallen/), [fountains](https://daten.stadt.sg.ch/explore/dataset/brunnenkataster/), [pedestrian crossings](https://daten.stadt.sg.ch/explore/dataset/fussgangerstreifen-stadt-stgallen/) | Street furniture at the real position | CC BY | Main source. In and around the old town: 996 lights, 39 fountains, 78 crossings |
| Our own photos | Reference for colours, windows, oriels and signs of each street | Own material | First choice as reference |
| Wikimedia Commons | Reference for further facades | Free licence, checked per image | Second choice |
| ambientCG, Poly Haven | Plaster, sandstone, wood, roof tiles, cobblestones | CC0 | Main source for surfaces |
| [City map portal of St. Gallen](https://map.stadt.sg.ch/stadtplan/ext/?lang=de) with 3D view | Visual reference and checks | No open licence found | View only, copy nothing. Ask the city if needed |

swisstopo permits editing and commercial use, attribution is mandatory ([terms of use](https://www.swisstopo.admin.ch/de/nutzungsbedingungen-kostenlose-geodaten-und-geodienste)).
Google Street View and similar services are not copied.

The building data is from 2022. Newer buildings in the area are identified with the aerial images of 2025 and OpenStreetMap and added.
Marktplatz and Bohl are shown in their present form: according to the [city](https://www.stadt.sg.ch/home/raum-umwelt/staedtische-projekte/neugestaltung-marktplatz--bohl-und-blumenmarkt.html), the start of the planned redesign has been postponed indefinitely.

## Style

Direction set by Adrian: realistic proportions, lively streets, free movement, calm dark controls.
Characters, icons, map, texts, music and the layout of the displays are designed independently and not taken from an existing game.
Embroidery is the game's own signature: the map and menus use fine lace patterns.

## What makes it feel like an open world

Kept deliberately simple, five points decided by Adrian:

| # | Point | Requirements | Stage |
|---:|---|---|---:|
| 1 | Camera behind the character | FR-021 | 1 |
| 2 | Enter any vehicle, three types | FR-005, FR-022 | 5 |
| 3 | Lively streets with traffic and reacting pedestrians | FR-017, FR-023, FR-024 | 5 |
| 4 | Good driving feel with engine sound and radio | FR-025 to FR-027 | 5 |
| 5 | Simple deliveries, for example bratwurst from Bohl to the abbey district | FR-020 | later |

## Stages

The last column is a recommendation, explained in the [plan overview](README.md#which-claude-model-for-which-work).

| # | Stage | Requirements | Done when | Claude model |
|---:|---|---|---|---|
| 1 | **New controls:** remove punching and dodging, hop with the space bar, jump to a place by clicking the map, camera behind the character | FR-001 to FR-004, FR-006 to FR-009, FR-013, FR-014, FR-021 | The current city runs live with the new controls, on PC and phone | Sonnet: small, clear changes |
| 2 | **Real shape of the old town:** script that turns terrain, buildings, trees, lights and fountains into game data. Houses still plain, with plaster colour and roof tiles | FR-004, FR-010 (2027), FR-015, FR-028, FR-029, FR-031, NFR-003, NFR-005, NFR-007 | The whole old town can be walked with real slopes, houses and roofs. Smooth on PC and phone | Opus: geodata and geometry |
| 3 | **One street finished:** facade kit with windows, shutters, cornices, oriels, dormers and shop fronts, tried out in Spisergasse | FR-030, NFR-001, NFR-002, NFR-006 | Adrian compares the street with photos and approves the look | Opus: the kit decides the look of everything after it |
| 4 | **Whole old town finished:** facade kit for all streets. By hand: cathedral and abbey district, St. Laurenzen, Waaghaus, Karlstor, Marktplatz and Bohl, the most important oriel houses | FR-018, FR-030, NFR-001 to NFR-003 | Every street of the old town is recognisable | Opus for cathedral, St. Laurenzen, Waaghaus and merging. Sonnet for single houses and shops |
| 5 | **Life:** better character models, pedestrians, bus and delivery traffic outside the pedestrian zone, three vehicle types, sound and radio | FR-005, FR-017, FR-022 to FR-027 | The old town feels lively, every vehicle can be entered and driven | Opus: physics, traffic and sound depend on each other |
| 6 | **Polish:** shops, performance on phones | FR-016, NFR-001 to NFR-004, NFR-008 | All "Shall" requirements for 2027 are met | Sonnet for shops, Opus for performance |
| 7 | **Loading around the player:** cut the world into tiles, load and unload them while moving, simplified distant houses, wider limits for walking, driving, traffic and the large map | FR-004, FR-009, FR-010 (2027), FR-017, NFR-001 to NFR-003 | The old town runs from tiles at least as smoothly as before, also on a phone | Opus: changes the base of the game |
| 8 | **Whole city from St. Fiden to Winkeln:** terrain, houses with real height and roof, streets, trees and names. Facades are generated to suit the district | FR-004, FR-010 (2027), FR-015, FR-028 to FR-031, NFR-005 | The player can walk and drive from St. Fiden to Winkeln without a loading screen | Opus: geodata and performance |
| 9 | **Known places of the districts by hand:** for example railway station, university, Rosenberg villas, Drei Weieren, cantonal hospital, Olma, the football stadium of FC St. Gallen in Winkeln (requested by Adrian) and Sitter bridges | FR-018, FR-030, FR-032 to FR-037 | Each district has places that Adrian recognises | Sonnet for single buildings, Opus for bridges, station and merging |
| 10 | **Requirements and plan** for the wishes of 2 January 2027 | FR-038, FR-040 to FR-045, NFR-007 | Adrian agrees with stages 11 to 14 | Opus, first draft of the requirements by Glimmer 1.5 |
| 11 | **Folder structure:** documentation, sources, images and program separated, program divided by domain. Files are only moved, the game does not change | NFR-007 | The [target structure](../software-architecture-specification.md#folders) is in place, pictures before and after are the same | Opus: touches almost every file |
| 12 | **Quality levels:** good, medium and low in one place, switch in the game | FR-040, NFR-001, NFR-002 | Desktop shows everything at good. A phone starts with low and can switch | Opus |
| 13 | **More detail in the city:** the packages below | FR-033, FR-038, FR-041 to FR-045 | Photo and game are compared side by side for each place | See the packages |
| 14 | **Merge:** test on PC and emulated phone, preview, sources | NFR-001 to NFR-005 | No script errors, frame rates of stage 12 are kept | Opus |

### Parallel packages of stage 9

Each package has its own files, so that several agents can work at the same time. Only the files named here are changed. One person or agent merges them in the end.

| Package | Files | Done when | Claude model |
|---|---|---|---|
| A **Life in the districts:** traffic, pedestrians and street lights around the player | `game/district-life.js` | Cars drive without getting stuck, people walk on the pavements | Opus |
| B **Bridges and underpasses:** surfaces above and below the ground, Sitter bridges, underpass of the railway station | `world/decks.js`, small hooks in `districts.js` | The player can walk and drive over bridges and through the underpass | Opus |
| C **Railway station:** station building, Bahnhofplatz, platforms and roofs, Rathaus, Oberstrasse | `districts/station.js` | Adrian recognises the square | Opus |
| D **South:** Drei Weieren, St. Georgen, valley station of the Mühleggbahn | `districts/south.js` | The ponds with the bath houses and the village centre are recognisable | Sonnet |
| E **West and north:** football stadium, shopping arena, university, Olma, hospital, church St. Leonhard | `districts/places.js` | Each place is recognisable from outside | Sonnet |
| G **Roter Platz and Espenmoos** | `districts/lounge.js`, `districts/espenmoos.js` | Both are recognisable next to a photo | Opus |
| H **Public transport and cars:** current colours, VBSG lettering, lines and destinations, riding along | `game/bus-rides.js`, `game/bus-data.js`, bodies in `game/vehicles.js` | FR-035 to FR-037 are met | Opus |
| I **More detail** for Marktplatz, old town and abbey district, then further sights by how well known they are | `world/market.js`, `world/abbey.js`, `districts/places.js` | Photo and game are compared side by side | Opus |
| F **Data by the local model:** kinds of shops, house colours from photos | `data/2027/shop-kinds.json`, first version of `districts/muehlegg.js`, texts | A check by hand finds few errors | Local model, checked by Claude |

**State on 2 January 2027:** packages A to I are merged into `main` and shown in the preview. They wait for Adrian's review. Open points:

- On Adrian's phone the first version stuttered. A lighter version is in the preview, its test on his phone is open.
- Oberstrasse has generated facades. Olma halls and hospital are built from measured shapes, no free photos were found.
- Neudorf church, Naturmuseum and Botanischer Garten lie east of the map data.
- Buses leave their line at some junctions (75 to 100 % of the time on it) and show `Umleitung` there. Trains stand at the station and do not move.
- Veranda of the bath house at Drei Weieren cannot be walked on.

Priorities set by Adrian on 1 January 2027: railway station, Marktplatz, old town, abbey district, Roter Platz, stadium in Winkeln, Espenmoos, Drei Weieren and St. Georgen come before all other sights. Each of them is compared with a free photo side by side. Photos are only a reference and are not used in the game.
Intermediate states are committed to the branch `plan-001-stage-9` and shown in the preview. The normal address stays as it is until Adrian decides.

### Parallel packages of stage 13

Each package has its own files below `src/js/`, so that they can be built at the same time. Small, checkable work is done by the local model **Glimmer 1.5** with `tools/ask_local.py`, Claude checks it and builds the rest.

| Package | Files | Done when | Glimmer 1.5 | Claude model |
|---|---|---|---|---|
| J **Neumarkt, Multergasse, Marktplatz** | `city/old-town/multergasse.js`, `city/old-town/market.js`, `city/places/neumarkt.js` | Every house in Multergasse has its own front with shop, sign and window display | Assigns shops to houses, writes market stalls and benches from an exact description | Opus for the fronts, Sonnet for shops |
| K **Grabenhalle, Kantonsspital, Stadtpark** | `city/places/grabenhalle.js`, `hospital.js`, `city-park.js` | The three places are recognisable next to a free photo, the park can be walked through | Trees, benches, info texts | Opus for the buildings, Sonnet for the park |
| L **Stadium and Olma with surroundings** | `city/places/stadium.js`, `olma.js` | Squares, access roads, parking and stops look like on the aerial image | Info texts, parked cars, flags, fences | Opus |
| M **Scooters and hotspots** | `traffic/scooters.js`, `ui/place-info.js` | Scooters can be rented and ridden in the whole city. The hotspot list mainly holds sights | Scooter model, hotspot list, info texts | Sonnet, Opus for riding |

Brand names of shops stay as they are until O-03 is decided.

**Glimmer 1.5 so far:** it sorted the kinds of shops (`data/2027/shop-kinds.json`), drafted the place texts (`data/2027/place-texts.json`) and the first version of the Mühleggbahn station. Claude checked and corrected all of it.

### Notes

The delivery missions (FR-020) were moved out of this plan at Adrian's request on 1 January 2027. The draft is kept in the branch `delivery-missions-draft`.
NFR-007 applies to every stage. Stage 3 is the most important checkpoint: only when one street looks right is the rest built.
A first version of the facade kit was brought forward at Adrian's request and is live in the current city. It is reused on the measured buildings.
The current city stays live until stage 3 is approved. The new one is shown at its own address path until then.

## Risks

| Risk | Response |
|---|---|
| Houses look too uniform | Vary colour, window axes, shutters and ground floor per house, model the important houses by hand |
| Too few reference photos for a street | Adrian photographs the street, starting with Spisergasse |
| The facades are too heavy for phones | Draw repeated parts once (instancing), show distant windows as texture only |
| The larger city is too heavy to load or to draw | Build stage 7 first and test it on a real phone before the data of stage 8 is added |
| Brand logos in the current game | Clarify before stage 3, see O-03 in the requirements |
| Traffic gets stuck or costs too much performance | Only simulate vehicles near the player, remove stuck vehicles out of sight |
| No suitable free music | Start with few pieces and record the licence of each one |
