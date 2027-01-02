# ADR-0002: Strict TypeScript, ES modules and Vite

Status: **Accepted**, implementation in [plan-005](../../plan/plan-005-code-structure.md)  
Date: 2 January 2027

## Context

The code consists of 70 classic scripts that share all names. Mistakes only show up in the running game, and many parts are built in parallel.

## Decision

All code becomes strict TypeScript in ES modules. Vite starts and builds the game. ESLint, Prettier and Vitest check every change. Three.js comes from npm.

## Alternatives

| Alternative | Assessment |
|---|---|
| Keep classic scripts | No build step, but no safety either. Names already collided. |
| JavaScript modules with JSDoc types | No build step, but types are more cumbersome and checked less strictly. |
| Another bundler | Possible, but Vite supports TypeScript, modules and static output without much setup. |

## Consequences

- A build step is needed before the game can be served.
- Renaming and moving is checked by the compiler.
- The rebuild takes time once: [plan-005](../../plan/plan-005-code-structure.md).
- The game does not get faster through this.
