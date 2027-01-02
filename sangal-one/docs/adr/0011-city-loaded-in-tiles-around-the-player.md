# 0011 - City loaded in tiles around the player

## Status
Accepted

## Date
2027-01-01

## Author
Adrian

## Context
The playable area grew from the old town to about 8.3 x 4.7 km, from St. Fiden to Winkeln.

Alternatives:
- **Load the whole city at the start:** Simple, but long loading and too much memory on phones.
- **Separate levels per district:** Needs loading screens and breaks the open world.

## Decision
The world is cut into tiles that are loaded and unloaded while the player moves. Distant houses are simplified. The old town is drawn once at the start.

## Consequences
- Positive: Short start, and there is room for further districts.
- Known cost or risk: Places built by hand must wait for their tile, and the border between old town and tiles needs care.
- Follow-up: Load the old town in tiles too, if the start takes too long on phones.
