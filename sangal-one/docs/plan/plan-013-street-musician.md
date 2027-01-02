# Plan 013: Street musician at Bärenplatz

Status: **Confirmed** by Adrian on 2 January 2027 ([FR-113](../software-requirements-specification.md#proposed-fr-113)). Built the same day, waits for Adrian to see and hear it (sample).

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-113](../software-requirements-specification.md#proposed-fr-113) | **1** Content entry, rules, tunes, accordion sound, figure, listeners, two voice files | Sonnet | – | Done |
| [FR-123](../software-requirements-specification.md#proposed-fr-123) | **3** Clarinet, standing figure, own tunes, second entry (confirmed by Adrian on 2 January 2027) | Sonnet | – | Done |
| [FR-089](../software-requirements-specification.md#proposed-fr-089) | **2** Move him and the listeners to the new people once they are in the game | Sonnet | – | Planned |

Differences from the requirement: the hands move but have no single fingers (point 2) until package 2. The murmur of FR-108 is not in the game yet, so point 7 is only prepared by a low level.

| Test | How | Result |
|---|---|---|
| FR-113 points 3, 5, 9, 10, 12 | Unit test `street-musician` | Passed |
| FR-123 points 3, 5, 6 | Unit test `street-musician` | Passed |
| FR-123 points 1, 2, 6 to 8 in the running game | Browser run on the Mac, pictures on the PC, Adrian listens | Not tested yet |
| FR-113 points 1, 2, 5 to 8, 11 in the running game | Browser run on the Mac, pictures on the PC, Adrian listens | Not tested yet |
