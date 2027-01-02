# Plan 022: people off the streets and lively places

Requirement: [FR-111](../software-requirements-specification.md#proposed-fr-111) and its [addition](../software-requirements-specification.md#proposed-fr-111-places). Builds on the near figures of [plan-010](plan-010-models-and-pictures.md); works with the simple figures too.

Numbers per place are in `src/content/2027/people.json` under `places` (`pc`, `phone`); turn them up there.

| Spec | Package | Status |
|---|---|---|
| FR-111 1 to 4 | Street rule with test, fixed walks moved off the streets and bus lanes (one walk in the Goliathgasse removed) | Built |
| FR-111 1, 2 | Stricter rule: nobody walks along a street or a track for more than 5 m, only straight across. One finder (`createStreetFinder`) answers for walks, busy places, strolls outside the old town, people who come to the player and visits. One walk beside the Marktplatz moved by 2 m | Built |
| FR-111 5 to 9, 10, 11, 14 | Places as content (numbers PC and phone): walkers, groups, benches. Marktplatz, Bärenplatz, Multergasse first, then station and Bohl, then the rest | Built |
| FR-111 15 | Groups in front of bars with clear glasses, beer and spritz | Built |
| FR-089 | Heads seen from close: hair lies on the head, knitted collar and cuffs, friendlier faces; arms and legs hang closer, loose hem instead of a cut at the belt | Built |
| FR-089 | Near people with a skeleton everywhere, 24 on high and 12 on medium | Built |
| FR-111 16 | 29 lanes as places with small numbers, people at shop windows; the nearest place is filled first | Built |
| FR-111 17 | Seven bodies instead of four, jackets, skirt, stripes; own colours per person through a map of the parts; `NearBatch` draws equal bodies in one call; fingers hold the glass | Built |
| FR-111 12 | Guests on restaurant terraces and at entrances | Planned |
| FR-111 11 | Bathers at the Drei Weieren, after the Mannenweiher sample (FR-110) is merged | Planned |

| Test | How | Result |
|---|---|---|
| FR-111 1, 2 | `tests/unit/street-rule.test.ts` | Passed for the whole city, 1226 tiles: fixed walks, busy places, waiting and seated guests, musicians, stands, more than 1000 random strolls outside the old town, and ways to the player. The test fails as soon as one of them runs along a carriageway |
| FR-111 16, 17 | `tests/unit/street-rule.test.ts`, `tests/unit/near-people.test.ts`, count per lane in the browser | Passed. In the browser (cloud, PC level) 2 to 11 people within 35 m of each lane. Draw calls PC: Marktplatz 871 to 830 or fewer, Neumarkt 1260 to 1229; phone unchanged. Speed and memory not measured yet |
| FR-111 3, 5 to 14 | Browser run on the Mac, speed and memory on the PC | Looked at in a few pictures only |
