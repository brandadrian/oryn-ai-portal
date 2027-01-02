# 0013 - One measured city, simplified city removed

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
Two cities existed side by side: a simplified first one and the measured one. Every change had to work in both.

Alternatives:
- **Keep both:** A fallback, but double work and double tests.
- **Keep only the simplified city:** Fewer triangles, but heights and shapes are wrong.

## Decision
Only the measured city remains. The tag `sangal-one-first-city` holds the last version with the simplified one.

## Consequences
- Positive: Less code, and all work goes into one city.
- Known cost or risk: No simpler city for very slow devices, the level low has to be enough.
- Follow-up: None.
