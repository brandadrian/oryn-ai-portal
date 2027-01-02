# 0016 - Own sounds and prepared voices

## Status
Accepted, replaced for ambient noises by [ADR 0022](0022-recorded-ambient-sounds.md)

## Date
2027-01-02

## Author
Adrian

## Context
Radio, traffic and figures need sound. NFR-005 and NFR-006 ask for clear rights and original work.

Alternatives:
- **Recordings of real radio stations or people:** Rights needed.
- **Voices from the browser:** Nothing to load, but they differ per device and are often missing for German.
- **Online voice service:** Good quality, but external requests and costs.

## Decision
Music and noises are created by the game's own code. Spoken lines are generated before with the free program Piper and stored as small audio files. Voices of real people are not imitated.

## Consequences
- Positive: No rights of others, same sound on every device, no external requests while playing.
- Known cost or risk: Swiss German is only approximated by a German voice.
- Follow-up: Replace the voices when a free Swiss German voice is good enough.
