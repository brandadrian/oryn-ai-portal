# 0004 - No framework for the user interface

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
The user interface consists of a start screen, a few menus, a map and bubbles above an area drawn with WebGL.

Alternatives:
- **Angular, React, Vue:** Useful for many forms and views. Here they would add download size and a second way of updating next to the game loop.
- **Menus drawn in WebGL:** Bad for text, search, keyboard and accessibility.

## Decision
Menus are plain HTML and CSS with small own components in TypeScript, for example one component for questions to the player.

## Consequences
- Positive: Little code to load on phones.
- Known cost or risk: Small components such as menus and questions are built and maintained by us.
- Follow-up: Review if forms and views grow a lot.
