# 0003 - Layers with checked dependencies

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
Shops, rules, drawing and menus stand in the same files. A change in one place has effects that nobody sees.

Alternatives:
- **Folders by topic only:** Close to today, but rules and drawing stay mixed.
- **Entity component system:** Good for thousands of equal objects, more abstract than this game needs.

## Decision
The code is split into `content`, `domain`, `world`, `audio`, `ui`, `app` and `shared`. `domain` knows neither Three.js nor the browser. `world`, `audio` and `ui` do not know each other, `app` connects them. The linter checks the [allowed imports](../plan/plan-005-code-structure.md#allowed-dependencies).

## Consequences
- Positive: Rules can be tested without a browser.
- Known cost or risk: Some things need an event or an interface where a direct call was enough before.
- Follow-up: Implementation in [plan-005](../plan/plan-005-code-structure.md).
