# ADR-0006: City from open survey and map data

Status: **Accepted**  
Date: 2 January 2027 (recorded afterwards, in use since the first version of the city)

## Context

The city should be as close to the real one as possible and the game is public.

## Decision

Terrain and building shapes come from swisstopo, streets, uses and stops from OpenStreetMap. Photos without a free licence are only looked at and never used as a texture.

## Alternatives

| Alternative | Assessment |
|---|---|
| Model everything by hand | Too much work for a whole city, and dimensions would be guesses. |
| Google Maps, Street View or 3D Tiles | The terms do not allow copying the content into an own game. |
| City map of the city (map.stadt.sg.ch) | No open licence, only for looking up. |

## Consequences

- Attribution is shown on the start screen and in the info menu.
- Sources and licences are listed in [QUELLEN.md](../../assets/sources/QUELLEN.md).
- Facades are not part of the data. They come from the facade kit or are built by hand.
