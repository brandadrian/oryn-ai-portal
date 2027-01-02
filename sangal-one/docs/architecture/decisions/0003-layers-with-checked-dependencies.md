# ADR-0003: Layers with checked dependencies

Status: **Accepted**, implementation in [plan-005](../../plan/plan-005-code-structure.md)  
Date: 2 January 2027

## Context

Shops, rules, drawing and menus stand in the same files. A change in one place has effects that nobody sees.

## Decision

The code is split into `content`, `domain`, `world`, `audio`, `ui`, `app` and `shared`. `domain` knows neither Three.js nor the browser. `world`, `audio` and `ui` do not know each other, `app` connects them. The linter checks the [allowed imports](../../plan/plan-005-code-structure.md#allowed-dependencies).

## Alternatives

| Alternative | Assessment |
|---|---|
| Folders by topic only | Close to today, but rules and drawing stay mixed. |
| Entity component system | Good for thousands of equal objects, more abstract than this game needs. |

## Consequences

- Rules can be tested without a browser.
- Some things need an event or an interface where a direct call was enough before.
