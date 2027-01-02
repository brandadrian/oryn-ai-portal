# SANGAL ONE Plans

A plan describes the order of work for one larger step. What the game must do is defined in the [Software Requirements Specification](../software-requirements-specification.md), and every stage of a plan names the requirements it fulfils.

| Plan | Goal | Status |
|---|---|---|
| [plan-001](plan-001-st-gallen-2027.md) | St. Gallen as it is today, in 2027 | In progress, stages 1 to 9 implemented, in review |
| [plan-002](plan-002-st-gallen-1910.md) | St. Gallen in 1910, at the peak of the embroidery industry | Draft, starts after plan-001 |
| [plan-003](plan-003-city-details.md) | More detail in the city, scooters, quality levels, folder structure | In progress |
| [plan-004](plan-004-events.md) | Events: match day, OLMA, Kinderfest, Aufgetischt, OpenAir | Planned |
| [plan-005](plan-005-code-structure.md) | Modules, TypeScript, clear folders and dependency rules | In progress, stages 1 to 5 done and live |
| [plan-006](plan-006-missions.md) | Missions on the phone | Training at Espenmoos built, the others are a draft |
| [plan-007](plan-007-hsg-audimax.md) | HSG as real as possible: hall, foyer and Audimax, mission «Management-Seminar» there | Confirmed, starts after plan-010 and plan-009 |
| [plan-008](plan-008-passages.md) | Walk through the passages of the old town and the abbey district | Confirmed, starts after plan-007 |
| [plan-009](plan-009-vehicles.md) | Buses and trains as in reality | Confirmed, starts with the MAN bus after the sample square of plan-010 |
| [plan-010](plan-010-models-and-pictures.md) | Nicer buses, people and details with pictures and models | Confirmed, starts after the conversion, the training, the phone and the faster load |
| [plan-011](plan-011-ambient-sounds.md) | Natural ambient sounds from recordings | Confirmed, starts after the conversion and once the recordings are there |
| [plan-016](plan-016-grabenhalle.md) | Grabenhalle alive outside | Sample built, Adrian looks at it |
| [plan-012](plan-012-frame-rate.md) | Limit and show the pictures per second | Done, Adrian tries it on a real screen |
| [plan-013](plan-013-street-musician.md) | Street musician at Bärenplatz | Built, waits for Adrian to see and hear it |
| [plan-015](plan-015-muehleggbahn.md) | Ride the Mühleggbahn to St. Georgen | Ride up live, way back, call button and kiosk built, walking into the stations open |
| [plan-014](plan-014-logo.md) | Logo of the game | Implemented, look in the running game open |
| [plan-017](plan-017-displays.md) | Departure boards, one style for the screen, posters | In progress |
| [plan-028](plan-028-station.md) | Station as in reality, then the hotspots | All four stages of the station built; test in the game open, then the hotspots |
| [plan-022](plan-022-lively-places.md) | People off the streets, lively places | In progress |
| [plan-018](plan-018-continue-after-reload.md) | Go on at the last place after a reload | Built, browser tests open |
| [plan-019](plan-019-banks-tibits-neumarkt.md) | Banks, Tibits and Neumarkt closer to reality | In progress, Tibits built and chosen |
| [plan-020](plan-020-cyclists.md) | Cyclists | Built and live |
| [plan-021](plan-021-cars.md) | Cars, vans and small lorries as in reality | Built, in the fourth preview |
| [plan-023](plan-023-signs.md) | Signposts with directions and street names | Sample built, waits for Adrian |
| [plan-025](plan-025-player-figures.md) | Saba and Ueli as modelled figures | Built, in the fourth preview |
| [plan-024](plan-024-drei-weieren.md) | Drei Weieren as in reality: water, shore, baths | In preview |
| [plan-034](plan-034-pipo-greeting.md) | Pipo's greeting at the start, crier and chestnut seller postponed | Greeting built, browser tests open |
| [plan-035](plan-035-simple-touch.md) | Simple touch controls with few buttons | In progress |
| [plan-026](plan-026-beer-gardens.md) | Restaurants with guests outside | Built at all places. Speed, memory and sound to be tested |
| [plan-027](plan-027-station-parks.md) | Small parks at the station with fountain, people and ice cream | Built at all three places, browser tests and comparison with photos open |
| [plan-033](plan-033-museum-quarter.md) | Museum quarter from the Kantonsschule to the Olma as in reality | Sample in progress |
| [plan-036](plan-036-olma-grounds.md) | Olma grounds on a normal day | Sample in progress |
| [plan-033](plan-033-museum-quarter.md) | Museum quarter from the Kantonsschule to the Olma as in reality | Sample built, not yet seen by Adrian |
| [plan-036](plan-036-olma-grounds.md) | Olma grounds on a normal day | Sample built, not yet seen by Adrian |
| [plan-038](plan-038-dialect-recordings.md) | Real dialect recordings for Walti, passers-by and a spectator | Confirmed, starts after preview 6 |
| [plan-031](plan-031-haus-des-doeners.md) | Haus des Döners to walk into | Sample built, Adrian has not seen it yet |
| [plan-021](plan-021-signs.md) | Signposts with directions and street names | Sample built, waits for Adrian |
| [plan-032](plan-032-facades.md) | Plaster, stains, shutters, flower boxes and lit windows | Built for the city, Adrian looks at it |

**Order of work** (Adrian, 2 January 2027): plan-005, then the training at Espenmoos ([FR-070](../software-requirements-specification.md#proposed-fr-070), [FR-082](../software-requirements-specification.md#proposed-fr-082)), the phone at the bottom right and the faster first load ([FR-095](../software-requirements-specification.md#proposed-fr-095)), then light and people with the Marktplatz as the sample, buses and trains, and after that the HSG.

This folder only holds plans for the implementation. Ideas that are not planned yet are in [Ideas for later](../ideas/README.md).

## How we work

```mermaid
flowchart LR
	Idea["Idea<br/>docs/ideas"] --> Spec["Requirement with ID<br/>docs"]
	Spec --> Confirm["Adrian confirms"]
	Confirm --> Plan["Plan with stages and packages<br/>docs/plan"]
	Plan --> Build["Implementation<br/>src"]
	Build --> Test["Test per requirement<br/>result in the plan"]
	Test -->|"not fulfilled"| Build
```

1. New ideas are first added to the requirements as **Proposed**, clear and with a check for every point. Adrian gets the link and confirms them. Before that there is no code. Ideas without a date are collected in [docs/ideas](../ideas/README.md), not here.
2. Every larger step gets its own plan file. It links to the requirements and does not repeat them.
3. Adrian approves the plan. Decisions about technology or structure are recorded as an [ADR](../adr/README.md).
4. A stage only implements the requirements it names. Packages with separate files run in parallel.
5. Every requirement is tested in the running game, and the result is written into the plan. New parts bring [repeatable tests](../adr/0019-browser-tests-as-scripts.md) with them.
6. When all stages are done, the plan is set to **Done**. Requirements and architecture stay up to date.

## Sample first

Every new part with a visible look starts in its plan with a **sample** step. This is a fixed rule.

1. One single example is built, for example one square, one vehicle or one screen.
2. It is shown in the preview (`tools/preview.sh`).
3. Adrian confirms the look.
4. Only then is the rest built.

An example is [plan-010](plan-010-models-and-pictures.md), with a square and a bus as samples. Changes without a visible look need no sample.

## Format of a plan

A plan that brings a new look names its sample first ([Sample first](#sample-first)). Each stage has a table with its packages and a table with its tests. [plan-003](plan-003-city-details.md) is the model for new plans.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| Linked IDs, for example FR-041 | What is built and in which files | Model and reason | Part for the local model | Planned, In progress, Done |

| Test | How | Result |
|---|---|---|
| FR-041 | Rent a scooter, ride it, leave it | Not tested yet, Fulfilled or Not fulfilled with the reason |

## Which Claude model for which work

The simpler model is enough for clear routine work and uses less of the usage limit. The stronger one pays off where a mistake causes a lot of rework. Each plan names the suitable model per stage.

| Model | Suitable for |
|---|---|
| **Opus** | Terrain and building data, driving and traffic, landmarks modelled by hand, merging parallel work, performance, finding difficult errors |
| **Sonnet** | Single houses and streets with the finished facade kit, shops and signs, delivery missions, simple controls, collecting sources, documentation |
| **Haiku** | Small, clearly described edits such as texts, colours and lists |
| **Glimmer 1.5** (local model) | Many similar, checkable pieces, see [findings](../glimmer-findings.md). Uses no usage limit, Claude checks every result |

These are recommendations from the work so far, not measured comparisons. The newest version of each model is the right choice.
