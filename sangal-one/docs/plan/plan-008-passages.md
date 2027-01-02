# Plan 008: Passages through houses

Status: **Confirmed** by Adrian on 2 January 2027, together with [FR-085](../software-requirements-specification.md#proposed-fr-085). Building starts after plan-005, the training at Espenmoos and plan-007.

Places and values: [passages.md](../assets/sources/passages.md).

## Order

After the conversion of [plan-005](plan-005-code-structure.md), the training at Espenmoos and the HSG of [plan-007](plan-007-hsg-audimax.md). First one passage as a test that Adrian walks through, then the rest. Times are estimates of Claude's working time.

## Sample first

Passage A (stage 1). Stage 2 starts after Adrian has confirmed its look. Adrian confirms the look in the preview ([rule](README.md#sample-first)).

## Stage 1: one passage as a test

Goal: passage A (Marktplatz → Neugasse) can be walked. Done when Adrian has walked through it in the preview. Estimate: 2 to 3 hours.

Today the Karlstor is cut by hand: footprint cells are freed and roof triangles removed. This becomes a general function that reads its values from content and also works on facades.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-085 #7 | Content file `src/content/2027/passages.json` and its schema | Sonnet | – | Planned |
| FR-085 #1–5 | Cut a passage: free the footprint, open the facades at both ends, build floor, walls and ceiling, keep vehicles out | Opus: geometry and collisions | – | Planned |

| Test | How | Result |
|---|---|---|
| FR-085 #1, 4, 5 | Browser test: walk both ways, along both walls, try with a scooter | Not tested yet |
| FR-085 #3, 6 | Pictures before and after | Not tested yet |

## Stage 2: old town and abbey district

Goal: passages B to I. Depends on stage 1. Estimate: 2 to 4 hours.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-085 #1–6 | 2A Old town B to F: values in the content file, hand-built facades adjusted | Sonnet | Further entries after the pattern of A | Planned |
| FR-085 #1–6 | 2B Abbey G to I: arches in the hand-built abbey wings | Opus: hand-built facades | – | Planned |

| Test | How | Result |
|---|---|---|
| FR-085 #1, 2, 4 | Browser test over all passages and K | Not tested yet |
| FR-085 #3, 6 | Pictures of every end | Not tested yet |
