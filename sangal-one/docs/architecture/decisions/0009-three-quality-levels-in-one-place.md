# ADR-0009: Three quality levels in one place

Status: **Accepted**  
Date: 2 January 2027

## Context

The game should use the full power of a PC and still run on a phone.

## Decision

There are the levels good, medium and low. All values are defined in one place, no other file asks for the device. A change takes effect after a short reload at the same place.

## Alternatives

| Alternative | Assessment |
|---|---|
| One level for all devices | Too slow on phones or too simple on a PC. |
| Change everything while playing | Textures and shadows would have to be created again at runtime, more code for a rare action. |

## Consequences

- New features must define their value per level.
- The level low also adapts to the measured frame rate.
