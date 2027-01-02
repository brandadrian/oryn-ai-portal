# 0022 - Recorded ambient sounds

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
The noises of city and vehicles are generated in the browser ([ADR 0016](0016-own-sounds-and-prepared-voices.md)). Adrian wants them to sound natural, cars too, and chose recordings from free sources.

Alternatives:
- **Better generated sounds:** Nothing to load and no licences, but engines, crowds and birds stay artificial.
- **Streaming from a sound service:** No files in the repository, but requests to third-party servers during play (NFR-008).
- **Paid or «royalty free» libraries:** Often good, but the files may not be published in a public repository.

## Decision
Ambient sounds are short recordings, cut and stored as files in the game, and loaded from the game's own server. Allowed licences: CC0 or public domain first, CC BY with credit second, and Adrian's own recordings. Every file is listed with source, author, licence and changes. Music, interface sounds and voices stay as in ADR 0016. This replaces ADR 0016 for the noises only.

## Consequences
- Positive: Places and vehicles sound real, a new sound is a file and an entry.
- Known cost or risk: More to download and more memory on phones. CC BY files need a credit in the game. The licence of an upload cannot be fully checked.
- Follow-up: Replace weak candidates with Adrian's own recordings of St. Gallen.
