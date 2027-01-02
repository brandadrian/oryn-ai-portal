# 0020 - One module per year

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
The game shows St. Gallen in 2027 and later in 1910 ([ADR 0012](0012-same-code-for-2027-and-1910.md)). A phone, a scooter or a bus of today must never appear in 1910, and nothing of 1910 in 2027. Adrian: "I want the years cleanly separated", without mixing them by `if` and `else`.

Alternatives:
- **Ask for the year where it matters:** Quick at first, but every new thing needs the question again, and a forgotten one puts a phone into 1910.

## Decision
- The start of the game loads exactly one year module, `src/years/2027/` or `src/years/1910/`. One file, `src/app/choose-year.ts`, makes this choice. Nothing else in the program knows which year it is.
- Both modules fill in the same type `CityYear`: places, people, vehicles, sounds, hotspots, start places and controls. What a year does not list does not exist in it.
- Content and measured data lie in folders per year: `src/content/2027/`, `src/content/1910/`, `public/data/2027/`, `public/data/1910/`. `src/content/shared/` holds only what is true in both.
- Technique is shared: walking, light, camera, tiles, building kit, figures, sound mixer.
- The folder rules forbid imports from one year into the other. The linter forbids the numbers 1910 and 2027 in program code outside `src/years/` and `choose-year.ts`.

## Consequences
- Positive: A year contains only what was put into it. A new person or vehicle cannot leak into the other year.
- Positive: The browser only loads the year that is played.
- Known cost or risk: The former scripts are all 2027. They become the module 2027 during stage 5 of [plan-005](../plan/plan-005-code-structure.md).
- Follow-up: A browser test per year lists everything that is in the scene and fails on things of the other year ([NFR-013](../software-requirements-specification.md#nfr-013)).
- Follow-up: Only the progress of a mission and the embroidery pass from one year to the other ([plan-006](../plan/plan-006-missions.md)).
