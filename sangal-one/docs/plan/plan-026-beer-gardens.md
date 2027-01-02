# Plan 026: restaurants with guests outside

Requirement: [FR-128](../software-requirements-specification.md#proposed-fr-128), confirmed by Adrian on 2 January 2027. Builds on the seated people and glasses of FR-111 ([plan-022](plan-022-lively-places.md)), so it is merged after that branch.

One restaurant is one entry in `src/content/2027/beer-gardens.json`: front of the house, direction, places of the tables. Sunshade colour and share of taken tables are given once for all. All tables together are one draw call and one for the shadow, all drinks on them are one more. Guests and held glasses are drawn with the other people. Terraces that are built by hand only register their tables and get guests.

## Stages

| Spec | Package | Status |
|---|---|---|
| FR-128 1 to 9 | Sample: Wirtschaft zur alten Post with 6 tables | Built, Adrian likes it |
| FR-128 1 to 9 | Schwanen, Splügen (garden at the car park), US-Mex, Blumenbergplatz 6 | Built |
| FR-128 1 to 9 | The seven proposed restaurants | Built, Osteria San Gallo with 1 table only |
| FR-128 2 | The tables that were in the game before: same look at 8 places, guests at the terraces built by hand | Built |

Two fixed walks of FR-111 in `people.json` were moved by a few metres, because they led through the new tables.

## Tests

| Test | How | Result |
|---|---|---|
| FR-128 1 | Picture of every place from the game | Tables and sunshades stand outside at all 20 places. Side and number of tables are assumptions, Adrian compares |
| FR-128 2 | `tests/unit/beer-garden.test.ts`, pictures | Passed: a third of the tables on a PC, half as many on a phone, two to four guests each |
| FR-128 3 | Pictures | The guests are the new people and differ. Movement not judged |
| FR-128 4 | `beer-garden.test.ts`, `ambience.test.ts` | Range of 28 m passed. Nobody has listened yet |
| FR-128 5 | `beer-garden.test.ts` against the measured houses, pictures | Passed: no chair in a wall, room behind every chair, carriageways and fixed walks free. Not walked to each door |
| FR-128 6 | Review | No logo, no photo |
| FR-128 7 | Review | One entry per restaurant, 20 exist |
| FR-128 8 | Draw calls counted in the cloud, see below. `speed` and `memory` on PC or Mac | Draw calls within the limits. Frame rate and memory not tested yet |
| FR-128 9 | Test of the years | The content belongs to 2027 only. Browser group `years` not run yet |

The first version had tables at or in house walls at Splügen, Neubad, Blumenmarkt, Blumenbergplatz 6 and Bierfalken. The map data is not exact enough there, so the test now reads the measured footprints.

### Draw calls

Counted with software rendering: before the gardens, with them, and together with PR 125 (more different people, people in every lane).

| Place | Phone (limit 1200) | PC (limit 1800) |
|---|---:|---:|
| Marktplatz | 648, 650, 655 | 861, 882, 783 |
| Multergasse | 662, 663, 640 | 872, 873, 843 |
| Neumarkt | 1153, 1154, 1155 | 1684, 1683, 1681 |

Triangles at Neumarkt together with PR 125: 1.74 million on a phone (limit 1.8), 3.06 million on a PC (limit 3.5). The people of the lanes were watched for 8 seconds near all 20 gardens, nobody walked through a table.
