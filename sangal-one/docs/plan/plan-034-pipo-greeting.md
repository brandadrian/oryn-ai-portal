# Plan 034: Pipo's greeting at the start

Status: **Confirmed** by Adrian on 2 January 2027 ([FR-137](../software-requirements-specification.md#proposed-fr-137)). Built, waits for the browser tests and for Adrian to see and hear it.

| Spec | Package | Claude | Local model | Status |
|---|---|---|---|---|
| [FR-137](../software-requirements-specification.md#proposed-fr-137) points 7 to 10 | **1** Greeting at the start: wave near Pipo, else radio call with subtitle; also when the game is started again with R; the usual call waits 30 s | Sonnet | – | Done |
| [FR-137](../software-requirements-specification.md#proposed-fr-137) points 1 to 6 and 11 | **2** Magenbrot crier and chestnut seller | Sonnet | – | Postponed |

The crier and the chestnut seller are postponed by Adrian on 2 January 2027 until there are better recordings. Their first version, with its places and tests, is on the branch `feat/fr-137-market-callers`, commit `aaf8e80`.

| Test | How | Result |
|---|---|---|
| FR-137 points 7, 9 (rules) | Unit tests `pipo-greeting`, `street-people` | Passed, and `npm run check` with Node 22 passed on 2 January 2027 (1093 tests, build) |
| FR-137 point 10 (recording there, licence) | Unit test `pipo-greeting`, model card: CC0 | Passed, and `npm run check` with Node 22 passed on 2 January 2027 (1093 tests, build) |
| FR-137 point 8 (greeting after a reload) | Compared with the start of FR-120 in the code: without the start screen the first click or key starts the greeting | Code read only |
| FR-137 points 7, 8 in the browser, on PC and phone | Browser tests | Not tested yet |
| FR-137 points 7, 10 by ear | Adrian listens | Not tested yet |
