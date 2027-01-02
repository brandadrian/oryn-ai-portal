# 0001 - Three.js as the 3D library

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
The city is drawn with Three.js since the first version. Terrain, facade kit, places and figures are written for it. Collisions, driving, traffic and sound are own code and work without a physics engine. The question came up before the rebuild with TypeScript.

Alternatives:
- **Babylon.js:** Stronger with physics (Havok), crowds, collisions and the inspector. All drawing code would have to be written again, the city would not look better or run faster by itself. First candidate for a fresh start.
- **PlayCanvas:** Engine with its own editor. Same rewrite, and our city is created from data, not in an editor.
- **Unity, Godot:** Made for native games. Web builds are large and start slowly on phones, everything would be written again.

## Decision
We keep Three.js.

## Consequences
- Positive: The existing city, figures and places stay usable.
- Known cost or risk: Crowds and physics are not included, they need a library or own code.
- Follow-up: Check a library for path finding before the events of [plan-004](../plan/plan-004-events.md), and a physics library such as Rapier only if real physics is needed. Three.js is updated after the rebuild, in its own step.
