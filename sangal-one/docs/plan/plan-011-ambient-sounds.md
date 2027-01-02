# Plan 011: Natural ambient sounds

Status: **Confirmed** by Adrian on 2 January 2027 ([FR-094](../software-requirements-specification.md#proposed-fr-094), [ADR 0022](../adr/0022-recorded-ambient-sounds.md)). 2027 first. Starts after the conversion of [plan-005](plan-005-code-structure.md) and once Adrian's [downloads](../assets/sources/ambient-sounds.md#to-download) are there.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-094](../software-requirements-specification.md#proposed-fr-094) | **1** Loader for recordings in `src/audio/`, entries in `src/content/`, seamless loops, size check, guide | Opus: timing and memory | – | Done |
| FR-094 | **2** Cut, level and store the [chosen recordings](../assets/sources/ambient-sounds.md), list them in QUELLEN.md and the credits | Sonnet | Entries from a finished list | Done |
| FR-094 | **3** Mix per place, engine steps inside and outside, bus and train | Opus | – | Done |
| [FR-096](../software-requirements-specification.md#proposed-fr-096) | **4** Ground under the feet, echo, sounds at places, announcement, Pipo and the mustard grumble. Rain and times of day come later | Sonnet | Entries from a finished list | In progress |
| [FR-108](../software-requirements-specification.md#proposed-fr-108) | **5** Murmur where figures are, Drei Weieren (loudspeakers, splashing, laughter), organ at St. Laurenzen | Sonnet | Entries from a finished list | Done |

| Test | How | Result |
|---|---|---|
| FR-094 | Unit tests (files, size, distance, cross-fade of the engine, memory), browser test of sound on PC with software graphics | Partly: loading and playing work, 2.2 MB of files, about 34 MB decoded. Nobody has listened yet, not tried on a phone |
| FR-096 | As above | Partly: points 1 (cobblestones use the paving steps, grass stays generated), 2, 3, 5 and 6 built, not heard. Open: 4 (no recording of the funicular), 7 to 9 (need new voices), 10 (no rain or times of day in the game) |
| FR-108 | Unit tests (murmur level, files, size, organ notes) | Partly: points 1 (level), 5 (files and memory limit) checked. Not heard by anyone, ponds and church not walked on a phone |
| FR-108, points 8 to 11 | Unit tests of murmur level and step pause, check of files | Built, not heard. The clinking and the places of the terraces are not checked in the game |
