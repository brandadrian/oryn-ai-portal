# Plan 004: Events

Status: **Planned**. Nothing is built yet. It starts after [plan-003](plan-003-city-details.md) is finished and Adrian has answered the open questions.

Requirements: FR-060 to FR-067 and FR-083 in the [Software Requirements Specification](../software-requirements-specification.md).

## Goal

The player can visit the city on a special day: a match day of FC St. Gallen, OLMA, Kinderfest, Aufgetischt or the OpenAir St. Gallen. The places stay the same, the event is an extra layer on top.

Plan-003 prepares this: the squares, the stadium and the Olma grounds keep their real free space.

## Overview

```mermaid
flowchart LR
	S1["1 Research and answers"] --> S2["2 Event layer and choice"] --> S3["3 Crowds"]
	S3 --> A["4A Match day"]
	S3 --> B["4B OLMA"]
	S3 --> C["4C Kinderfest"]
	S3 --> D["4D Aufgetischt"]
	S3 --> E["4E OpenAir"]
	A --> S5["5 Merge and test"]
	B --> S5
	C --> S5
	D --> S5
	E --> S5
```

Files are below `src/js/events/`.

## Sample first

One stall and a few figures of the first event, before the event and the others are built. Adrian confirms the look in the preview ([rule](README.md#sample-first)).

**Olma:** its sample is one bratwurst stall with five visitors between the halls (4B1). The layout and the facts are in [olma.md](../assets/sources/olma.md).

## Stages

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| all | **1** Research: routes, places, stalls and dress of each event | Sonnet: research with sources | Turns the findings into lists | Planned |
| [FR-060](../software-requirements-specification.md#fr-060), [FR-061](../software-requirements-specification.md#fr-061) | **2** `events.js`: choose, load and remove an event | Opus | Menu texts | Planned |
| [FR-062](../software-requirements-specification.md#fr-062) | **3** `crowds.js`: many simple figures on paths and in circles | Opus: speed | Figures per path from an exact description | Planned |
| [FR-063](../software-requirements-specification.md#fr-063), [FR-067](../software-requirements-specification.md#fr-067) | **4A** `match-day.js` | Opus: stadium, chants | Lines, positions of stands | Planned |
| [FR-064](../software-requirements-specification.md#proposed-fr-064), [FR-045](../software-requirements-specification.md#fr-045) | **4B1** Olma sample: one bratwurst stall with seller and five visitors between the halls | Opus | Lines of the seller | Planned |
| [FR-064](../software-requirements-specification.md#proposed-fr-064) | **4B2** Arena, halls, stalls, fun fair, visitors, parade | Opus: arena, halls, rides | Names of stalls, positions | Planned |
| [FR-077](../software-requirements-specification.md#proposed-fr-077), [FR-067](../software-requirements-specification.md#fr-067) | **4B3** Animals, pig race, sounds | Opus: race, animals | Names of piglets, lines of the announcer | Planned |
| [FR-065](../software-requirements-specification.md#fr-065), [FR-067](../software-requirements-specification.md#fr-067) | **4C** `kinderfest.js` | Opus: parade | Order of the parade | Planned |
| [FR-066](../software-requirements-specification.md#fr-066), [FR-067](../software-requirements-specification.md#fr-067) | **4D** `aufgetischt.js` | Opus: performers | Lines, positions of the circles | Planned |
| [FR-083](../software-requirements-specification.md#fr-083), [FR-067](../software-requirements-specification.md#fr-067) | **4E** `openair.js`: stage, tents, food stands, crowd, muddy paths | Opus: place, music, crowd | Names of invented bands, lines, positions of the tents | Planned |
| [NFR-001](../software-requirements-specification.md#nfr-001), [NFR-002](../software-requirements-specification.md#nfr-002) | **5** Merge and test, preview | Opus | – | Planned |

**Done when** every event can be visited in the preview, every test has a result and a normal day is as fast as before.

| Test | How | Result |
|---|---|---|
| FR-60 | Choose each event in both menus, reload, check that only one is active | Not tested yet |
| FR-61 | Start and end each event, compare number of objects, memory and frame rate with a normal day | Not tested yet |
| FR-62 | Walk through the crowd, drive a bus towards it | Not tested yet |
| FR-63 | Walk with the fans from Bahnhof Winkeln to the stadium | Not tested yet |
| FR-64 | Checks 1 to 12 of the [detail](../software-requirements-specification.md#proposed-fr-064) | Not tested yet |
| FR-77 | Checks 1 to 7 of the [detail](../software-requirements-specification.md#proposed-fr-077) | Not tested yet |
| FR-65 | Watch the whole parade pass | Not tested yet |
| FR-66 | Visit each circle | Not tested yet |
| FR-83 | Walk from the entrance to the stage and through the tents, check all names and signs for real bands and logos | Not tested yet |
| FR-67 | Listen to a recording of each event | Not tested yet |

**OpenAir:** it began in 1977 on the Ätschberg in Abtwil and moved to the Sittertobel in 1981 ([University of St. Gallen](https://www.unisg.ch/de/universitaet/ueber-uns/geschichte/chronologie/sitter-in/)). The measured city has streets named after the valley (Sittertobelweg, Sittertalstrasse). Stage 1 checks if the meadow of the festival lies inside the measured area and is walkable.

## Open questions for Adrian

| # | Question | Proposal |
|---:|---|---|
| 1 | Which event comes first? | Match day, because the stadium is ready and the way through the city shows much of it |
| 2 | Should an event start by itself on its real date? | No, the player chooses it. The real date may be a hint on the start screen |
| 3 | Can the player take part, for example bet on a piglet or throw a coin into the hat? | Yes, in a small way: cheer, bet without money, give a franc |
| 4 | What happens when somebody orders mustard with the bratwurst? | Outraged people, as in the [ideas](../ideas/README.md) |
| 5 | May the event be called «OpenAir St. Gallen»? | Yes, the name as for the other events (O-03), without the logo |
