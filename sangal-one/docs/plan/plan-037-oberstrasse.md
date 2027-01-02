# Plan 037: Oberstrasse in detail

Requirement: [FR-139](../software-requirements-specification.md#proposed-fr-139), confirmed by Adrian on 2 January 2027 with the three proposals in its table of decisions. 2027 only. Stage 1 is the sample. Stages 2 to 4 start after Adrian has confirmed its look.

Models: Opus for stage 1 and for all work on the ground, because it changes where people walk and vehicles drive. Sonnet for the houses of stages 2 to 4. Glimmer 1.5 has no part.

## Sources

| Key | Source | Gives | Does not give |
|---|---|---|---|
| S | swisstopo swissBUILDINGS3D 3.0 (2022) and swissALTI3D, already in the tiles of the game | Footprint, height, roof shape, ground height | Floors, windows, colours, doors |
| O | OpenStreetMap (ODbL), read on 2 January 2027 | Street, crossings, kerbs, traffic lights, bus stops, some trees and names | Floors, roof colour or facade colour of these houses: none of them has such a tag |
| A | [swisstopo SWISSIMAGE](https://www.swisstopo.admin.ch/de/orthobilder-swissimage-10-cm), only looked at | Roof colour, dormers, road markings, forecourts, parking, trees, masts by their shadow | Facades, anything under tree crowns |
| W | Wikimedia Commons, searched on 2 January 2027 around six points of the section and by four search words | No usable street photo of this section was found | |
| P | Own phone photos from the pavement | Facades, doors, stairs, walls, fences, stop furniture, lamps, wires | Not there yet |

## Open, because no source shows it

| Part | Until there is a source |
|---|---|
| Floors, window axes, balconies, oriels, shutters and facade colour of every house | The facade stays simple. Floors are worked out from the eaves height and marked as estimated |
| Doors, steps, landings and railings | A path to the door only where the aerial photo shows one |
| Height and material of walls, hedges and fences | Left out, unless the shadow in the aerial photo shows them |
| Shelter, bench and sign at the bus stops | Only what OpenStreetMap says: no shelter at Geltenwilenstrasse and Ruckhalde |
| Overhead wires and their holders | Left out |
| Girder, abutments and clearance of the railway bridge seen from the side | Kept as it is in the game |

## Section

From Teufener Strasse (x=-565, z=602) to the railway bridge (x=-1316, z=1065). The sample ends at Geltenwilenstrasse (x=-745, z=696). The game tiles hold 63 houses within 30 m of the middle of the street, 32 of them within 12 m. The requirement names 72 and 33: it was counted in another way, the list below is the one that is worked through.

The aerial photo shows no strip of grass between kerb and pavement at the places looked at. Near the bridge the grass lies behind the southern pavement. No other bridge over the street was seen, tree crowns hide parts.

## Stage 1: Teufener Strasse to Geltenwilenstrasse (sample)

| Spec | Package | Claude | Status |
|---|---|---|---|
| FR-139 3, 4 | Why a strip of grass and grey uneven areas show beside the street, then pavement, kerbs, forecourts, parking, walls and gardens as on the aerial photo | Opus | Planned |
| FR-139 5 | Centre, edge and cycle lane markings, crossings, stop lines | Opus | Planned |
| FR-139 1, 2 | The houses of the table below: colour of roof and plaster, floors, paths to the doors, as far as a source shows it | Sonnet | Planned |
| FR-139 7, 8 | Masts, lamps, traffic lights, signs and trees | Sonnet | Planned |
| FR-139 12 | People stay on pavements and crossings | Opus | Planned |

No bus stop of the street lies in the sample (FR-139 6 comes in stages 2 and 3).

## Houses of stage 1

| House (OpenStreetMap way) | Side | x, z | To the street | Eaves / ridge | Kind in the game | Names on the map | Sources |
|---|---|---|---:|---|---|---|---|
| 131850214 | south | -573, 638 | 15.2 m | 15.1 / 16.0 m | town | - | S, O, A |
| 145465275 | north | -591, 556 | 24.4 m | 18.6 / 22.8 m | town | - | S, O, A |
| 392709328 | south | -602, 620 | 8.3 m | 17.5 / 17.5 m | block | - | S, O, A |
| 431467259 | south | -625, 636 | 11.5 m | 15.4 / 17.3 m | town | - | S, O, A |
| 392709320 | south | -637, 655 | 18.9 m | 10.6 / 10.7 m | villa | - | S, O, A |
| 431467261 | south | -662, 674 | 17.1 m | 17.0 / 17.0 m | town | stoffwechsel | S, O, A |
| 392329250 | north | -678, 621 | 19.8 m | 11.7 / 13.2 m | villa | - | S, O, A |
| 392709273 | south | -688, 705 | 21.7 m | 15.4 / 15.8 m | town | - | S, O, A |
| 392330567 | north | -695, 653 | 7.7 m | 9.1 / 10.8 m | villa | - | S, O, A |
| 309651725 | south | -708, 718 | 24.1 m | 18.5 / 18.5 m | town | - | S, O, A |
| 392329847 | north | -716, 668 | 9.5 m | 19.1 / 19.1 m | town | - | S, O, A |
| 392329846 | north | -725, 676 | 8.1 m | 18.6 / 18.6 m | town | - | S, O, A |
| 948055021 | north | -729, 653 | 27.4 m | 3.6 / 3.6 m | modern | - | S, A |
| 309651723 | south | -732, 732 | 29.3 m | 17.7 / 18.7 m | town | - | S, O, A |
| 392329750 | north | -737, 680 | 8.3 m | 18.9 / 19.1 m | town | Haki's Shisha Lounge | S, O, A |
| 309651724 | south | -738, 711 | 9.1 m | 13.7 / 13.8 m | town | - | S, O, A |

## Next stages

| Stage | Part | Parts of FR-139 | Status |
|---|---|---|---|
| 2 | Geltenwilenstrasse to about x=-950 | 1 to 5, 6 (Geltenwilenstrasse), 7, 8, 12 | Planned, after the look of stage 1 |
| 3 | About x=-950 to the stop Ruckhalde | 1 to 5, 7, 8, 12 | Planned |
| 4 | Stop Ruckhalde and the railway bridge | 1 to 8, 9, 12 | Planned |

## Houses of stages 2 to 4

| House (OpenStreetMap way) | Side | x, z | To the street | Eaves / ridge | Kind in the game | Names on the map | Sources |
|---|---|---|---:|---|---|---|---|
| 392329540 | north | -748, 665 | 28.6 m | 17.4 / 18.4 m | town | - | S, O, A |
| 309651722 | south | -764, 740 | 23.7 m | 12.0 / 16.5 m | town | - | S, O, A |
| 424874129 | north | -777, 688 | 9.0 m | 21.5 / 25.2 m | town | Historischer Polizeiposten | S, O, A |
| 309651719 | south | -788, 731 | 9.0 m | 11.3 / 11.3 m | villa | - | S, O, A |
| 309651721 | south | -793, 755 | 25.0 m | 11.9 / 13.2 m | villa | - | S, O, A |
| 392708910 | north | -805, 708 | 10.7 m | 15.6 / 15.7 m | town | - | S, O, A |
| 309651716 | south | -809, 743 | 9.7 m | 10.6 / 10.6 m | villa | - | S, O, A |
| 309651720 | south | -814, 761 | 23.0 m | 12.2 / 15.1 m | town | - | S, O, A |
| 309651715 | north | -823, 718 | 9.5 m | 15.3 / 15.3 m | town | - | S, O, A |
| 309651736 | south | -827, 777 | 27.5 m | 14.0 / 15.5 m | town | - | S, O, A |
| 309651718 | north | -831, 702 | 27.9 m | 14.0 / 14.1 m | town | - | S, O, A |
| 117856130 | north | -837, 725 | 10.0 m | 14.1 / 14.1 m | town | - | S, O, A |
| 309651738 | south | -845, 783 | 26.9 m | 10.8 / 12.7 m | villa | - | S, O, A |
| 309651737 | south | -853, 767 | 8.1 m | 16.1 / 16.2 m | town | - | S, O, A |
| 309651717 | north | -859, 716 | 26.7 m | 11.8 / 15.5 m | town | - | S, O, A |
| 770635412 | north | -861, 744 | 8.7 m | 13.9 / 17.0 m | town | - | S, O, A |
| 770635411 | north | -866, 725 | 23.9 m | 10.1 / 11.4 m | villa | - | S, O, A |
| 117856011 | north | -883, 735 | 24.6 m | 12.8 / 16.7 m | town | - | S, O, A |
| 117856004 | north | -895, 768 | 8.5 m | 7.7 / 10.2 m | villa | - | S, O, A |
| 309653361 | south | -900, 808 | 12.8 m | 13.4 / 14.6 m | villa | Kindertagesstätte TRIP TRAP | S, O, A |
| 117856184 | north | -912, 778 | 9.5 m | 7.4 / 10.0 m | villa | - | S, O, A |
| 117855999 | north | -933, 791 | 10.3 m | 7.7 / 10.0 m | hall | - | S, O, A |
| 117856002 | north | -944, 801 | 11.2 m | 7.9 / 10.2 m | villa | - | S, O, A |
| 117856116 | north | -961, 811 | 12.1 m | 7.9 / 10.2 m | villa | - | S, O, A |
| 309653363 | south | -964, 861 | 19.1 m | 12.5 / 12.5 m | villa | - | S, O, A |
| 309653362 | south | -984, 867 | 15.0 m | 13.3 / 15.2 m | town | - | S, O, A |
| 117855998 | north | -984, 823 | 12.1 m | 8.7 / 11.4 m | villa | - | S, O, A |
| 309653365 | south | -990, 881 | 29.6 m | 7.5 / 8.7 m | villa | - | S, O, A |
| 309653371 | south | -1005, 878 | 16.9 m | 12.0 / 13.4 m | villa | - | S, O, A |
| 117856153 | north | -1010, 840 | 6.7 m | 10.0 / 12.1 m | villa | - | S, O, A |
| 117856151 | north | -1026, 825 | 26.9 m | 8.4 / 11.3 m | villa | - | S, O, A |
| 309653370 | south | -1027, 892 | 27.2 m | 15.1 / 15.1 m | town | - | S, O, A |
| 770635414 | south | -1033, 874 | 7.2 m | 11.9 / 13.8 m | villa | - | S, O, A |
| 309653381 | south | -1072, 890 | 9.3 m | 13.8 / 13.9 m | town | - | S, O, A |
| 309653382 | south | -1089, 905 | 8.0 m | 14.6 / 20.2 m | town | - | S, O, A |
| 309653383 | south | -1111, 917 | 7.7 m | 11.3 / 13.0 m | villa | - | S, O, A |
| 309653384 | south | -1135, 930 | 7.9 m | 13.6 / 13.6 m | town | - | S, O, A |
| 309653386 | south | -1154, 950 | 8.4 m | 14.2 / 14.2 m | town | - | S, O, A |
| 309653390 | south | -1179, 969 | 8.4 m | 14.3 / 14.3 m | block | - | S, O, A |
| 309653411 | north | -1184, 934 | 9.4 m | 7.8 / 7.8 m | villa | - | S, O, A |
| 309653391 | north | -1211, 957 | 8.6 m | 9.9 / 10.0 m | villa | - | S, O, A |
| 1525575876 | north | -1214, 939 | 25.8 m | 9.0 / 10.5 m | villa | - | S, O, A |
| 309653392 | north | -1221, 970 | 8.9 m | 13.4 / 14.4 m | town | - | S, O, A |
| 309653393 | north | -1236, 981 | 10.2 m | 9.8 / 9.9 m | villa | - | S, O, A |
| 309653413 | north | -1251, 1009 | 9.2 m | 17.3 / 17.8 m | town | Isäbähnli, um die Ecke, Goldigä Schnitt | S, O, A |
| 1476225103 | south | -1285, 1072 | 14.7 m | 8.3 / 12.2 m | villa | - | S, O, A |
| 309653414 | north | -1287, 1006 | 26.0 m | 8.2 / 8.2 m | modern | - | S, O, A |

## Not part of this

Leaves, grass and ground of the whole city ([FR-104](../software-requirements-specification.md#proposed-fr-104), [FR-106](../software-requirements-specification.md#proposed-fr-106)), facades of other streets (FR-134), vehicles ([FR-087](../software-requirements-specification.md#proposed-fr-087)), interiors ([FR-118](../software-requirements-specification.md#proposed-fr-118)) and the side streets beyond the first house.

## Tests

| Test | How | Result |
|---|---|---|
| FR-139 1 | Houses of this plan with their sources, picture next to the photo | Not tested yet |
| FR-139 2 | Walk to each entrance that a source shows | Not tested yet |
| FR-139 3 | Aerial photo next to the view from above | Not tested yet |
| FR-139 4 | Aerial photo next to the view from above, unit test of the new ground | Not tested yet |
| FR-139 5 | Aerial photo next to the view from above | Not tested yet |
| FR-139 6 | Picture, ride with line 7 | Not tested yet |
| FR-139 7 | List with sources, picture | Not tested yet |
| FR-139 8 | Aerial photo next to the view from above | Not tested yet |
| FR-139 9 | Picture from both sides, drive through | Not tested yet |
| FR-139 10, 11 | Review of texts and sources | Not tested yet |
| FR-139 12 | Watch for 2 minutes | Not tested yet |
| FR-139 13 | `tools/test.sh speed` and `memory` before and after | Not tested yet |
