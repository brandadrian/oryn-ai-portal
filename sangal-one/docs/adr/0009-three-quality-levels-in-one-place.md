# 0009 - Three quality levels in one place

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
The game should use the full power of a PC and still run on a phone.

Alternatives:
- **One level for all devices:** Too slow on phones or too simple on a PC.
- **Change everything while playing:** Textures and shadows would have to be created again at runtime, more code for a rare action.

## Decision
There are the levels good, medium and low. All values are defined in one place, no other file asks for the device. A change takes effect after a short reload at the same place.

## Consequences
- Positive: All differences between the devices can be seen and changed in one file.
- Known cost or risk: Every new feature must define its value per level. A change needs a short reload.
- Follow-up: Measure the frame rates after larger additions.
