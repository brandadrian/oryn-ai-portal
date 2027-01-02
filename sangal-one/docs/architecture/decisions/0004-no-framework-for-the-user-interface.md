# ADR-0004: No framework for the user interface

Status: **Accepted**, implementation in [plan-005](../../plan/plan-005-code-structure.md)  
Date: 2 January 2027

## Context

The user interface consists of a start screen, a few menus, a map and bubbles above an area drawn with WebGL.

## Decision

Menus are plain HTML and CSS with small own components in TypeScript, for example one component for questions to the player.

## Alternatives

| Alternative | Assessment |
|---|---|
| Angular, React, Vue | Useful for many forms and views. Here they would add download size and a second way of updating next to the game loop. |
| Menus drawn in WebGL | Bad for text, search, keyboard and accessibility. |

## Consequences

- Little code to load on phones.
- If forms and views grow a lot, this decision is checked again.
