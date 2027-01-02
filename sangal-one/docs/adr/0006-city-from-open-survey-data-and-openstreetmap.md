# 0006 - City from open survey data and OpenStreetMap

## Status
Accepted

## Date
2027-01-01

## Author
Adrian

## Context
The city should be as close to the real one as possible and the game is public.

The decision has been in use since the first version of the city and was recorded afterwards.

Alternatives:
- **Model everything by hand:** Too much work for a whole city, and dimensions would be guesses.
- **Google Maps, Street View or 3D Tiles:** The terms do not allow copying the content into an own game.
- **City map of the city (map.stadt.sg.ch):** No open licence, only for looking up.

## Decision
Terrain and building shapes come from swisstopo, streets, house numbers, shops, uses and stops from OpenStreetMap, street lights and fountains from the open data of the city. OpenStreetMap requires attribution and is licensed under the ODbL, swisstopo requires attribution, the city data uses CC BY. Photos without a free licence are only looked at and never used as a texture.

## Consequences
- Positive: Distances, heights and building shapes match the real city.
- Known cost or risk: Facades are not part of the data. They come from the facade kit or are built by hand.
- Follow-up: Keep the attribution on the start screen and in the info menu up to date. Sources are listed in [QUELLEN.md](../assets/sources/QUELLEN.md).
