# ADR-0008: Generated first, landmarks by hand

Status: **Accepted**  
Date: 2 January 2027 (recorded afterwards, in use since the first version of the city)

## Context

The whole city can be visited, but only a few places are known well enough to be recognised.

## Decision

All houses are generated from measured shapes and a facade kit. Known places replace the generated version with their own module.

## Alternatives

| Alternative | Assessment |
|---|---|
| Only generated | Runs everywhere, but the city could be any city. |
| Only by hand | Not possible for a whole city. |

## Consequences

- Modules for places need the measured shape as their base.
- Tiles are loaded around the player, distant buildings are simplified.
- Equal parts are drawn as instances or merged, so the number of draw calls stays low.
