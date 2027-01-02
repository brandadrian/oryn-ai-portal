# 0007 - Static files without an own server program

## Status
Accepted

## Date
2026-12-31

## Author
Adrian

## Context
The game has one player, no accounts and no shared state.

The decision has been in use since the first version of the city and was recorded afterwards.

Alternatives:
- **Query map services while playing:** Depends on other services, their limits and their availability.
- **Own backend:** Needed for multiplayer or shared scores only.

## Decision
nginx serves static files behind the existing gateway. All external data is prepared during development, the game itself only loads from our own server.

## Consequences
- Positive: Simple and cheap to run, a version can be rolled back by exchanging a folder.
- Known cost or risk: Settings are only stored in the browser of the player. Multiplayer is not possible.
- Follow-up: Review if several players or shared scores are wanted.
