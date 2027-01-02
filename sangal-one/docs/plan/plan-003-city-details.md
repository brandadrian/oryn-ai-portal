# Plan 003: City details

Status: **In progress**, started on 2 January 2027. Stages 1 to 3 are done and live, stage 4 is running.

Follows [plan-001](plan-001-st-gallen-2027.md), which built the whole city. Requirements: [Software Requirements Specification](../software-requirements-specification.md). Architecture: [Software Architecture Specification](../software-architecture-specification.md).

## Goal

The city looks richer where people know it, runs at full quality on a PC and smoothly on a phone, and the project is tidy: documentation, images and program are separated.

Not part of this plan: the Säntispark (see [ideas](../ideas/README.md)), 1910 and missions.

## Overview

```mermaid
flowchart LR
	S1["1 Spec and plan"] --> S2["2 Folder structure"] --> S3["3 Quality levels, measured city live"]
	S3 --> A["4A Figures, scooters, start screen"]
	S3 --> B["4B Places in the centre"]
	S3 --> C["4C Places in the districts"]
	S3 --> D["4D Train, Rega, radio"]
	A --> S5["5 Merge, test, preview"]
	B --> S5
	C --> S5
	D --> S5
	S5 --> G["Adrian looks at the preview"] --> L["Live"] --> C6["6 Clean code"]
```

Stage 2 runs alone, because it touches almost every file. Stage 3 comes before the places, so that every new place uses the levels from the start. The packages of stage 4 run in parallel.

Glimmer 1.5 is the local model. What it is used for and how well it works is in the [findings](../glimmer-findings.md).

## Stage 1: Spec and plan

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| all below | Requirements, plan, architecture, ideas | Structure, checks, plan | First draft of FR-040 to FR-045 | Done |

**Done when** Adrian has seen the plan and agrees with the format. Agreed on 2 January 2027.

## Stage 2: Folder structure

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [NFR-007](../software-requirements-specification.md#nfr-007) | Move documentation, sources, images and program into the [target structure](../software-architecture-specification.md#folders) | Opus: everything depends on the paths | – | Done |

**Done when** the target structure is in place and the game is unchanged.

| Test | How | Result |
|---|---|---|
| NFR-007 | Every script is loaded, no broken link in the documents, pictures before and after are the same, both cities on PC and emulated phone | Fulfilled: no script errors, 60 frames per second in both cities, Klosterplatz identical, Marktplatz and station differ only by moving people and vehicles |

## Stage 3: Quality levels and quieter background

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-040](../software-requirements-specification.md#fr-040), [NFR-001](../software-requirements-specification.md#nfr-001), [NFR-002](../software-requirements-specification.md#nfr-002) | `core/quality/levels.js` with all values, `core/quality/quality.js` for the level low, switch in `ui/info.js` | Opus: performance | – | Done |
| [FR-026](../software-requirements-specification.md#fr-026) | Background noise in `audio/sound.js` | Opus | – | Done |

**Done when** a PC shows everything at good without automatic reduction, and a phone starts with low and can switch.

| Test | How | Result |
|---|---|---|
| FR-040 | Start on PC and emulated phone, switch, reload | Fulfilled: PC starts with good, phone with low. The choice survives a reload, the player stays at the same place. Good has no automatic reduction |
| NFR-001 | Frame rate at Marktplatz and while moving through the old town at good | Fulfilled: 60 frames per second in both, measured at the size of a phone screen and at 1280 x 720, Full HD follows in stage 5 |
| FR-026 | Compare the volume of the background noise before and after | Fulfilled in the settings: city noise lowered from 0.11 to 0.02, road noise to a third. Adrian listens |
| NFR-002 | Emulated phone with a processor slowed down 5 times at low | Fulfilled in the emulation: Marktplatz 57, station 60, moving through the old town 59 frames per second. A real phone is open |

## Stage 3b: The measured city goes live

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-032](../software-requirements-specification.md#fr-032), [NFR-007](../software-requirements-specification.md#nfr-007) | Compare both cities, take over what is missing, remove the first city and the parameter `stadt=echt`, switch the normal address | Opus | – | Done |

| Test | How | Result |
|---|---|---|
| FR-032 | Ten views in both cities side by side, regression on PC and emulated iPhone, check of the live address | Fulfilled: flags in Multergasse and wall lanterns in Spisergasse were missing and are added. No script errors, 60 frames per second |

## Stage 4: Places, figures and traffic

Files are below `src/js/`. Each package works in its own copy and only changes its own files. The new files were created and listed in `core/boot.js` before the packages started, so that merging is simple. The live address keeps the state of stage 3 until Adrian has seen the preview.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-054](../software-requirements-specification.md#fr-054), [FR-055](../software-requirements-specification.md#fr-055) | **Settings and credits:** `ui/settings.js`, `ui/info.js`, `audio/sound.js` | Opus | – | Done |
| [FR-048](../software-requirements-specification.md#fr-048), [FR-049](../software-requirements-specification.md#fr-049) | **Start screen and characters:** `ui/start.js`, `people/characters.js` | Opus: figures, punch, camera | – | Done |
| [FR-052](../software-requirements-specification.md#fr-052), [FR-053](../software-requirements-specification.md#fr-053) | **Pipo and the man with the «Stutz»:** `people/street-people.js` | Opus | Lines | In progress |
| [FR-041](../software-requirements-specification.md#fr-041) | **Scooters:** `traffic/scooters.js` | Opus: riding, model | List of places | In progress |
| [FR-042](../software-requirements-specification.md#fr-042) | **Marktplatz and Bohl:** `city/old-town/market.js`, `market-houses.js` | Opus: facades from photos | Describes photos | In progress |
| [FR-056](../software-requirements-specification.md#fr-056) | **Oberer Graben:** `city/old-town/graben.js` | Opus | Describes photos | In progress |
| [FR-050](../software-requirements-specification.md#fr-050), [FR-043](../software-requirements-specification.md#fr-043) | **Blumenbergplatz and Grabenhalle:** `city/places/blumenbergplatz.js`, `grabenhalle.js` | Opus | Describes photos | In progress |
| [FR-046](../software-requirements-specification.md#fr-046) | **Appenzeller Bahn:** `traffic/railway.js`, `railway-data.js`, `tools/build_railway.py` | Opus: track, traffic, stops | – | In progress |
| [FR-057](../software-requirements-specification.md#fr-057), [FR-058](../software-requirements-specification.md#fr-058), [FR-059](../software-requirements-specification.md#fr-059) | **University, its figures and spoken lines:** `city/places/university.js`, `people/campus-people.js`, `audio/voices.js` | Opus | Lines of the students | In progress |
| [FR-068](../software-requirements-specification.md#fr-068) | **Bratwurst stands and Wurst-Trudi:** `people/mustard.js` | Opus | Her lines | Done |
| [FR-050](../software-requirements-specification.md#fr-050) | **Station and surroundings:** `city/places/station.js` | Opus | Assigns shops | Planned |
| [FR-042](../software-requirements-specification.md#fr-042) | **Neumarkt and Multergasse:** `city/places/neumarkt.js`, `city/old-town/multergasse.js` | Opus | Assigns shops | Planned |
| [FR-043](../software-requirements-specification.md#fr-043), [FR-047](../software-requirements-specification.md#fr-047) | **Kantonsspital, Rega, Stadtpark:** `city/places/hospital.js`, `city-park.js`, `traffic/helicopter.js` | Opus | Park furniture | Planned |
| [FR-044](../software-requirements-specification.md#fr-044), [FR-045](../software-requirements-specification.md#fr-045) | **Stadium and Olma:** `city/places/stadium.js`, `olma.js` | Opus | Flags, fences | Planned |
| [FR-051](../software-requirements-specification.md#fr-051) | **Drei Weieren:** `city/places/south.js` | Opus | Info texts | Planned |
| [FR-027](../software-requirements-specification.md#fr-027) | **Two radio stations, Balkan and polka:** `audio/radio.js` | Sonnet: sound and check | Melodies and rhythms | Planned |
| [FR-038](../software-requirements-specification.md#fr-038) | **Hotspots and info texts:** `ui/hotspots.js`, `ui/guide.js`, `ui/search.js`, `tools/build_search.py` | Opus | – | Done |

**Done when** each place is recognisable next to a free photo and the frame rates of stage 3 are kept. Shops keep their real names (O-03).

Decisions made on the way:
- The Saba and Ueli on the start screen stand at the chosen place, so the player sees where the game begins.
- Punching is the key B and a button on the phone. The person hit staggers with stars above the head and runs away. Ueli has no punch.
- OpenStreetMap allows the attribution of a game on the start screen and in a menu ([guideline](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines)), so the line at the bottom of the picture is gone.
- «News vom Tagblatt» is the News Café Musikbar, Oberer Graben 8.

| Test | How | Result |
|---|---|---|
| FR-038 | The list mainly holds sights, every jump lands on a walkable spot with the sight in view. Search for 11 words, among them HSG, Kybunpark, suedbar and a word that does not exist | Search fulfilled. Two of 32 jumps (hospital, Neumarkt) still look at a wall, they follow with their packages |
| FR-041 | Rent a scooter, ride it, leave it, at several places, on PC and emulated phone | Not tested yet |
| FR-042 | Walk through all three, compare with photos side by side | Not tested yet |
| FR-043 | The same, and walk all paths of the park | Not tested yet |
| FR-044 | Compare with photos and the aerial image, walk and drive around the stadium | Not tested yet |
| FR-045 | The same for the Olma grounds | Not tested yet |
| FR-046 | Watch a passage at Marktplatz and Spisertor, check track and stops against OpenStreetMap, colours against a recent photo | Not tested yet |
| FR-047 | Watch an approach, landing and departure, check the landing place against sources | Not tested yet |
| FR-027 | Switch through all stations, listen to a recording of both new ones | Not tested yet |
| FR-048 | Start at each of the six places, on PC and emulated phone | Not tested yet |
| FR-049 | Play both characters, punch a pedestrian with Saba, check that Ueli cannot | Not tested yet |
| FR-050 | Compare with photos side by side, walk around | Not tested yet |
| FR-051 | Compare with photos side by side, walk around all three ponds | Not tested yet |
| FR-052 | Walk up to both, listen to a recording, let the Rega fly | Not tested yet |
| FR-053 | Trigger the meeting, give and decline, with keys and touch | Not tested yet |
| FR-054 | Change quality and volume, reload, on PC and emulated phone | Not tested yet |
| FR-055 | Start screen and info menu on PC and phone against the OpenStreetMap guideline | Not tested yet |
| FR-056 | Compare with photos side by side, walk around | Not tested yet |
| FR-057 | The same, arrive through the hotspot | Not tested yet |
| FR-058 | Arrive through the hotspot, listen to all lines, check the sources of the quotes | Not tested yet |
| FR-059 | Recognise the recordings again with speech recognition | Not tested yet |
| FR-068 | `tools/test.sh trudi`: she asks at both stands, sells without mustard, runs after whoever wants mustard, gives up and goes back. Order by click and touch | Passed, PC and phone view |

## Stage 5: Merge and test

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [NFR-001](../software-requirements-specification.md#nfr-001) to [NFR-005](../software-requirements-specification.md#nfr-005) | Merge, regression, preview, sources | Opus | – | Planned |

**Done when** every test above has a result and the preview shows the merged state.

| Test | How | Result |
|---|---|---|
| NFR-001 to NFR-003 | Measure frame rates and start time again | Not tested yet |
| NFR-004 | Chrome on PC and emulated iPhone. Firefox, Safari and a real phone are checked by Adrian | Not tested yet |
| NFR-005 | Every photo looked at is listed in [reference photos](../assets/sources/photo-references.md) | Not tested yet |

## Stage 6: Clean code

Moved to its own plan: [plan-005](plan-005-code-structure.md). Station, hospital, stadium with Olma and Drei Weieren are built after it, directly in the new structure.

## Sample first

Stage 7: one truck. Stage 8: the loading screen with one picture and one saying, before the other pictures and sayings are made. Adrian confirms the look in the preview ([rule](README.md#sample-first)).

## Stage 7: Schützengarten truck

Comes after the conversion of [plan-005](plan-005-code-structure.md) and is built directly in the new structure. [FR-086](../software-requirements-specification.md#proposed-fr-086) is confirmed.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-086](../software-requirements-specification.md#proposed-fr-086) | New type `truck` in `src/content/2027/road-vehicles.json` and in the mix of `road-traffic.json`, body with lettering in `src/world/vehicles/truck-body.ts` next to `van-body.ts`, sound in `vehicle-sounds.ts`, tests in `tests/unit/road-traffic/` | Sonnet: clearly described, follows the van | Values of the type from the spec, checked by the content check | Planned |

**Done when** every point of FR-086 has a result. Estimate: half a day.

| Test | How | Result |
|---|---|---|
| FR-086 | Points 1 to 8 as listed in the requirement, picture next to Adrian's photo | Not tested yet |

## Stage 8: Loading screen

Confirmed by Adrian on 2 January 2027 ([FR-092](../software-requirements-specification.md#proposed-fr-092)). Starts after [plan-005](plan-005-code-structure.md).

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-092](../software-requirements-specification.md#proposed-fr-092) 1, 2, 4, 6, 7 | **7A** Which parts are needed, progress and errors in `src/domain/city/`, connected to start screen and jumps | Opus: loading of the city | – | In progress |
| [FR-092](../software-requirements-specification.md#proposed-fr-092) 3, 8, 9, 10 | **7B** Screen in `src/ui/`, sayings in `src/content/2027/`, six pictures made from the game by a tool | Sonnet: clear screen and content | Further sayings | In progress |

**Done when** the test below has a result and the preview shows it.

| Test | How | Result |
|---|---|---|
| FR-092 | All checks of the requirement on PC and emulated phone, then Adrian on the phone | Points 1 to 3, 7, 9 and 10: unit tests and `loading.spec` passed on PC and emulated phone, without a graphics card. Points 4, 6 and 8: unit tests only. Point 5 and Adrian's phone: not tested yet |

Measured before the plan, on 2 January 2027 on the live version with a Mac with M2 Pro: 14 MB up to the start screen, «Los gehts» ready after 5.8 s. Choosing another place: ready after 0.5 to 0.9 s, everything loaded after 2.9 to 3.7 s with 0.7 to 1.6 MB. Phone: not measured.

## Stage 9: Fast first load

Confirmed by Adrian on 2 January 2027 ([FR-095](../software-requirements-specification.md#proposed-fr-095)). Comes after the conversion of [plan-005](plan-005-code-structure.md), together with stage 8. The packages are in the order of their effect, each one is measured before and after.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-095](../software-requirements-specification.md#proposed-fr-095) 5 | **9A** Pictures as WebP, `public/assets/images/` and `src/legacy/core/assets.js` | Sonnet: clear and checkable | – | In progress |
| [FR-095](../software-requirements-specification.md#proposed-fr-095) 6, 7 | **9B** Compression and cache rules in `nginx.conf` and `docker-compose.yml`, find out why the live server sends none. Publishing only with Adrian's yes | Sonnet: small, checked on the live address | – | Done, live since 2 January 2027 with Adrian's yes |
| [FR-095](../software-requirements-specification.md#proposed-fr-095) 1, 2 | **9C** Loading screen in `index.html`, progress of the start in `src/main.js` | Sonnet: small and clear | Sayings | In progress |
| [FR-095](../software-requirements-specification.md#proposed-fr-095) 8, 9 | **9D** Near surroundings first, walkable places and textures later or in a worker | Opus: order of the start, performance | – | In progress |

**Done when** the test below has a result on the preview.

| Test | How | Result |
|---|---|---|
| FR-095 | All checks of the requirement, start time before and after each package | Points 1, 2 and 5 built (pictures to be looked at by Adrian). 6 and 7 live since 2 January 2027: text is sent compressed, a first visit loads about 40 % less. 8 built. 9: walkable places are found after the start, painted textures are unchanged because their random numbers also shape the city. Points 3, 4: not measured yet |

## Stage 10: Sample Tibits

Confirmed by Adrian on 2 January 2027 (FR-119, written on the branch `docs/fr-119-banks-tibits-neumarkt`). Only row 1, the Tibits. It is built twice, once by Sonnet and once by Opus, and Adrian picks one from the pictures before the other houses are built.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-119 1, 5, 6 | **10A** Tibits by Opus: `src/world/places/tibits/`, `src/content/2027/tibits.json` | Opus: comparison with Sonnet | – | Built, waits for Adrian's choice |

**Done when** Adrian has picked one version.

| Test | How | Result |
|---|---|---|
| FR-119 1, 5, 6 | `npm run check` with `tests/unit/tibits.test.ts`: windows, lettering, position, triangles | Passed on 2 January 2027, 833 tests. 13,881 triangles, 8,524 more only close by |
| FR-119 1 | Pictures of both versions from the same three places, next to photos | Not tested yet |
| FR-119 6 | Speed and memory on PC and phone | Not tested yet |
| FR-095 | All checks of the requirement, start time before and after each package | Points 1, 2 and 5 built (pictures to be looked at by Adrian). 6 and 7 prepared for `/vorschau/` only, not tried with nginx. 8 built. 9: walkable places are found after the start, painted textures are unchanged because their random numbers also shape the city. Points 3, 4: not measured yet |
