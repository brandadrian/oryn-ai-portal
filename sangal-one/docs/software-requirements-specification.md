# SANGAL ONE Software Requirements Specification

Status: **Draft**

## Introduction

This document specifies what the system must do. How it is built is described in the [Software Architecture Specification](software-architecture-specification.md).

Weights used to categorize the requirements:

- **Shall:** Indicates a mandatory requirement that must be implemented to meet the system's objectives.
- **Should:** Represents a highly desirable requirement that is not mandatory but would significantly enhance the system if included.
- **May:** Denotes an optional requirement that could be implemented if resources and time allow, but is not critical to the system's success.

## Customer Problems or Needs

- Adrian wants to explore St. Gallen freely in a game, today and in 1910.
- The current game only shows the old town in summer and contains punching, which is no longer wanted.
- Places on the map cannot be clicked today, and the space bar does not make the character hop.

## Stakeholders

| Id | Stakeholder | Role |
|---|---|---|
| S-01 | Adrian | Client, approves the plan and the stages. |
| S-02 | Player | Plays in the browser on a PC or phone. |
| S-03 | Development | Implements and operates the game. |
| S-04 | Rights holders | Provide maps, photos and geodata under their terms. |

## Overall description

The player chooses an era and stands in St. Gallen. They walk, run, hop or drive through the city, open the map, jump to a place with a click and switch the era there.

## Scope

**In scope**
- Old town, abbey district, Marktplatz, Bohl and railway station in the eras 2027 and 1910.
- Free exploration on foot and by vehicle, on PC and phone.

**Out of scope**
- Punching, weapons and other violence.
- Multiplayer mode and user accounts.
- A scientifically exact reconstruction of 1910.

## Use case specification

- UC-01 Explore the city on foot
- UC-02 Drive a vehicle
- UC-03 Jump to a place on the map
- UC-04 Switch the era
- UC-05 Visit a place or shop
- UC-06 View the sources

## Functional Requirements

| ID | Name | Description | Weight | Stakeholder | Use case |
|---|---|---|---|---|---|
| FR-001 | Walk and run | The player can walk and run in all directions. | Shall | S-01 | UC-01 |
| FR-002 | Hop | On foot, the space bar makes the character hop and land on the ground again. | Shall | S-01 | UC-01 |
| FR-003 | Look around | The player can change the viewing direction with the mouse or a finger. | Shall | S-02 | UC-01 |
| FR-004 | Obstacles | The character and the vehicle cannot pass through buildings. | Shall | S-02 | UC-01, UC-02 |
| FR-005 | Drive | The player can enter and leave a vehicle and drive it. In the vehicle, the space bar brakes. | Shall | S-01 | UC-02 |
| FR-006 | Minimap | A small map shows the position and viewing direction. | Shall | S-02 | UC-01, UC-02 |
| FR-007 | Large map | The player can open and close the large map. | Shall | S-01 | UC-03 |
| FR-008 | Jump by click | A click or tap on the large map moves the character to that place and closes the map. | Shall | S-01 | UC-03 |
| FR-009 | Safe destination | If the destination is inside a building or not walkable, the character lands at the nearest walkable spot. | Shall | S-02 | UC-03 |
| FR-010 | Two eras | The city is playable in the eras 2027 and 1910. | Shall | S-01 | UC-04 |
| FR-011 | Switch era | The player can switch the era and stays at the same place. FR-009 applies here too. | Shall | S-01 | UC-04 |
| FR-012 | Key places 1910 | The embroidery exchange, Marktplatz, Hotel Hecht and the abbey district are recognisable in 1910. | Shall | S-01 | UC-05 |
| FR-013 | No punching | The game contains no punching and no dodging. Pedestrians do not attack. | Shall | S-01 | UC-01 |
| FR-014 | Touch controls | All functions required by a "Shall" can also be used without a keyboard. | Shall | S-01 | UC-01 to UC-06 |
| FR-015 | Show sources | The game shows the sources and licences of the images and data used. | Shall | S-04 | UC-06 |
| FR-016 | Visit shops | The player can enter selected shops. | Should | S-01 | UC-05 |
| FR-017 | Lively streets | Pedestrians and traffic match the selected era. | Should | S-01 | UC-01 |
| FR-018 | Place information | At important places the player briefly learns what they see and what is documented or approximated. | Should | S-02 | UC-05 |
| FR-019 | Experience embroidery | In 1910 the player can see an embroidery workshop from the inside. | Should | S-01 | UC-05 |
| FR-020 | Missions | The player can complete small missions, for example bringing a pattern to the embroidery exchange. | May | S-01 | UC-05 |

## Non Functional Requirements

| ID | Name | Description | Weight | Stakeholder |
|---|---|---|---|---|
| NFR-001 | Smooth on PC | On a PC with a dedicated graphics card the game runs in Full HD with at least 60 frames per second. | Should | S-02 |
| NFR-002 | Smooth on phone | On a current mid-range phone the game runs with at least 30 frames per second. | Should | S-02 |
| NFR-003 | Fast start | With a 50 Mbit/s connection the player can start walking after 10 seconds at most. | Should | S-02 |
| NFR-004 | No installation | The game runs in current versions of Chrome, Firefox, Safari and Edge. | Shall | S-02 |
| NFR-005 | Clarified rights | Source and licence are documented for every image and data set used. | Shall | S-04 |
| NFR-006 | Originality | Characters, icons, controls and music are not taken from an existing game. | Shall | S-01 |
| NFR-007 | Maintainability | Program, data, images and documentation are stored separately. | Shall | S-01 |
| NFR-008 | Privacy | The game collects no personal data and loads nothing from third-party servers during play. | Shall | S-02 |

## Assumptions and open issues

| # | Topic | Affects | Owner | Status |
|---:|---|---|---|---|
| A-01 | 1910 is the best year for the heyday of embroidery, based on exports and available photos. | FR-010, FR-012 | S-01 | Assumption, reasons in [plan-002](plan/plan-002-st-gallen-1910.md) |
| A-02 | The game is developed further in the folder `sangal-one`, not in a new repository. | NFR-007 | S-01 | Assumption, derived from the request to rename its `html` folder to `src` |
| A-03 | The map of 1899 is close enough to 1910 if the map of 1911 cannot be used. | FR-010, FR-012 | S-03 | Assumption, checked in the test area |
| O-01 | How large is the playable area? Proposal: old town, abbey district and railway station, around 1.5 x 1 km. | FR-010 | S-01 | Open |
| O-02 | Should missions be included from the start? Proposal: free exploration first. | FR-020 | S-01 | Open |
| O-03 | Should real brand names and logos stay in the public game? Proposal: replace them with invented names. | FR-016, NFR-005 | S-01 | Open |
| O-04 | Usage rights for the city map of 1911. | FR-010 | S-03 | Open |
