# ADR-0001: Three.js as the 3D library

Status: **Accepted**  
Date: 2 January 2027

## Context

The city is drawn with Three.js since the first version. Terrain, facade kit, places and figures are written for it. Collisions, driving, traffic and sound are own code and work without a physics engine. The question came up before the rebuild with TypeScript.

## Decision

We keep Three.js.

## Alternatives

| Alternative | Assessment |
|---|---|
| Babylon.js | Stronger with physics (Havok), crowds, collisions and the inspector. All drawing code would have to be written again, the city would not look better or run faster by itself. First candidate for a fresh start. |
| PlayCanvas | Engine with its own editor. Same rewrite, and our city is created from data, not in an editor. |
| Unity, Godot | Made for native games. Web builds are large and start slowly on phones, everything would be written again. |

## Consequences

- Crowds for the events ([plan-004](../../plan/plan-004-events.md)) need a separate check, for example a library for path finding.
- If real physics is needed, a library such as Rapier can be added next to Three.js.
- The version is fixed during the rebuild and updated afterwards in its own step.
