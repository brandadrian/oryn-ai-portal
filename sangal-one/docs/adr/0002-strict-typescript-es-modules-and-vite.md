# 0002 - Strict TypeScript, ES modules and Vite

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
The code consists of 70 classic scripts that share all names. Mistakes only show up in the running game, and many parts are built in parallel.

Alternatives:
- **Keep classic scripts:** No build step, but no safety either. Names already collided.
- **JavaScript modules with JSDoc types:** No build step, but types are more cumbersome and checked less strictly.
- **Another bundler:** Possible, but Vite supports TypeScript, modules and static output without much setup.

## Decision
All code becomes strict TypeScript in ES modules. Vite starts and builds the game. ESLint, Prettier and Vitest check every change. Three.js comes from npm.

## Consequences
- Positive: Renaming and moving is checked by the compiler.
- Known cost or risk: A build step is needed before the game can be served, and the rebuild takes time once. The game does not get faster.
- Follow-up: Implementation in [plan-005](../plan/plan-005-code-structure.md).
