# Plan 026: restaurants with guests outside

Requirement: [FR-128](../software-requirements-specification.md#proposed-fr-128), confirmed by Adrian on 2 January 2027. Builds on the seated people and glasses of FR-111 ([plan-022](plan-022-lively-places.md)), so it is merged after that branch.

One restaurant is one entry in `src/content/2027/beer-gardens.json`: front of the house, direction, sunshade colour, share of taken tables, places of the tables. The tables of a garden are one mesh, so a garden costs one draw call and one for its shadow. Guests and held glasses are drawn with the other people.

## Stages

| Spec | Package | Status |
|---|---|---|
| FR-128 1 to 9 | Sample: Wirtschaft zur alten Post with 6 tables | Built, Adrian has not seen it |
| FR-128 1 to 9 | Schwanen, Splügen (garden at the car park), US-Mex (its 4 tables), Blumenbergplatz 6 | Planned, after Adrian has confirmed the look |
| FR-128 2 | Guests at the other tables that are already in the game, a third of them | Planned |
| FR-128 1 to 9 | The seven proposed restaurants | Planned |

At Marktplatz and Neumarkt almost no draw calls are left (phone 1195 of 1200, PC 1744 of 1800, told by the coordination on 2 January 2027). US-Mex is measured before more is added there.

## Tests of the sample

| Test | How | Result |
|---|---|---|
| FR-128 1 | Picture from the game, desktop size | Tables and sunshades stand in front of the house. Side and number of tables are assumptions |
| FR-128 2 | `tests/unit/beer-garden.test.ts`, picture | Passed: 2 of 6 tables on a PC with 5 guests, 1 on a phone |
| FR-128 3 | Picture | The guests are the new people and differ. Movement not judged |
| FR-128 4 | `beer-garden.test.ts`, `ambience.test.ts` | Range of 28 m passed. Nobody has listened yet |
| FR-128 5 | `beer-garden.test.ts`, picture | 1.5 m along the house and the carriageways are free. Not walked |
| FR-128 6 | Review | No logo, no photo |
| FR-128 7 | Review | One entry per restaurant. Only one entry exists so far |
| FR-128 8 | `tools/test.sh speed` and `memory` on PC or Mac | Not tested yet |
| FR-128 9 | Test of the years | The content belongs to 2027 only. Browser group `years` not run yet |
