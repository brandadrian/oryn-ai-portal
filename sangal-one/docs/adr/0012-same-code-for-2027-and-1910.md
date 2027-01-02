# 0012 - Same code for 2027 and 1910

## Status
Accepted

## Date
2027-01-01

## Author
Adrian

## Context
The player should later switch between today and 1910, in the heyday of the embroidery industry.

Alternatives:
- **A second game for 1910:** Independent, but every improvement would have to be made twice.

## Decision
An era consists of data and settings. Both use the same coordinates (LV95 with a common origin) and the same program.

## Consequences
- Positive: The player stays at the same place when switching, and improvements work in both eras.
- Known cost or risk: Code must not assume things that only exist today, for example cars or bus lines.
- Follow-up: How the years are kept apart is decided in [ADR 0020](0020-one-module-per-year.md).
- Follow-up: Check with the first tiles of [plan-002](../plan/plan-002-st-gallen-1910.md).
