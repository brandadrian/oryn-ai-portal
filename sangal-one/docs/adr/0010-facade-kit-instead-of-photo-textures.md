# 0010 - Facade kit instead of photo textures

## Status
Accepted

## Date
2027-01-01

## Author
Adrian

## Context
The first version used facade photos as textures. They mixed styles, and every photo needs a clear licence.

Alternatives:
- **Photos as textures:** Close to the real house, but only with photo rights, and light and perspective do not match.
- **Generated pictures as textures:** No photo rights needed, but details of the real house would be invented.

## Decision
Facades are built from a kit of plaster, windows, shutters, oriels, balconies, half-timbering and shop fronts. Photos are only looked at. Surfaces such as plaster and roof tiles come from free texture libraries.

## Consequences
- Positive: One consistent style, no photo rights needed, and windows keep their depth when the player stands close.
- Known cost or risk: Houses only look like the real ones when their features are described one by one.
- Follow-up: Extend the kit when a known house cannot be built with it.
