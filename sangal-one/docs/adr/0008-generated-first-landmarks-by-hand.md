# 0008 - Generated first, landmarks by hand

## Status
Accepted

## Date
2027-01-01

## Author
Adrian

## Context
The whole city can be visited, but only a few places are known well enough to be recognised.

The decision has been in use since the first version of the city and was recorded afterwards.

Alternatives:
- **Only generated:** Runs everywhere, but the city could be any city.
- **Only by hand:** Not possible for a whole city.

## Decision
All houses are generated from measured shapes and a facade kit. Known places replace the generated version with their own module.

## Consequences
- Positive: The whole city exists, and the known places are recognisable.
- Known cost or risk: Every place built by hand costs time and needs the measured shape as its base.
- Follow-up: Review the facade kit when new districts look too similar.
