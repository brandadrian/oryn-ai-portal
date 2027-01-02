# ADR-0007: Static files without an own server program

Status: **Accepted**  
Date: 2 January 2027 (recorded afterwards, in use since the first version of the city)

## Context

The game has one player, no accounts and no shared state.

## Decision

nginx serves static files behind the existing gateway. All external data is prepared during development, the game itself only loads from our own server.

## Alternatives

| Alternative | Assessment |
|---|---|
| Query map services while playing | Depends on other services, their limits and their availability. |
| Own backend | Needed for multiplayer or shared scores only. |

## Consequences

- Simple and cheap to run, a version can be rolled back by exchanging a folder.
- Settings are stored in the browser of the player.
- Multiplayer would need a new decision.
