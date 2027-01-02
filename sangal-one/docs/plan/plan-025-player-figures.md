# Plan 025: Saba and Ueli as modelled figures

Requirement: [FR-125](../software-requirements-specification.md#proposed-fr-125). Starts when the face fix of the new people (FR-111) is on its branch. Time estimates are estimates.

## Stage 1: sample in the preview

Goal: both figures can be compared next to the new people. Done when Adrian likes the pictures. Depends on FR-111. Estimate: 2 to 3 hours.

| Spec | Package | Claude | Local model | Status |
|---|---|---|---|---|
| FR-125 1-4 | `saba` and `ueli` in `tools/models/build_people.py`: build, height, clothes, hair; toothpick, moustache, glasses | Opus | none | Done |
| FR-125 5-7 | The player figure uses `src/world/people/model-person.ts` for walking, running, bike, scooter, riding along and punch, with today's figure as fallback (`world/people/player/model-figure.ts` copies its joints) | Opus | none | Done |
| FR-125 8-10 | Movement while standing: `domain/people/idle-stance.ts` (when and how far, per character), `world/people/player/idle-pose.ts` (bones) | Opus | none | Done |

## Stage 2: switch on

Goal: the new figures are the ones of the game. Depends on Adrian's yes to stage 1. Estimate: 1 hour.

| Test | How | Result |
|---|---|---|
| FR-125 1-4 | Pictures from front and side next to new people | Fulfilled: Adrian saw the first picture on 2 January 2027 («ja die ist super»); eyes, hairline and cheek were improved after close-ups from the Mac |
| FR-125 5 | Unit tests; browser tests on PC or Mac | Unit tests pass. Seen in the game: choice, walking, scooter. Browser tests `models`, `start`, `traffic`, `football`, `trudi`, `phone`, `pictures`, `years` are open |
| FR-125 6 | `tools/test.sh speed` and `memory` on PC or Mac | Not tested yet |
| FR-125 7 | Test of the years | Not tested yet |
| FR-125 8-10 | Unit tests, picture sequence, start screen in the browser | Unit tests pass, feet stay within 12 mm. Sequence made, Adrian's look is open |
