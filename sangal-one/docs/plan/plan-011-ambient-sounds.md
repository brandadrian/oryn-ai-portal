# Plan 011: Natural ambient sounds

Status: **Confirmed** by Adrian on 2 January 2027 ([FR-094](../software-requirements-specification.md#proposed-fr-094), [ADR 0022](../adr/0022-recorded-ambient-sounds.md)). 2027 first. Starts after the conversion of [plan-005](plan-005-code-structure.md) and once Adrian's [downloads](../assets/sources/ambient-sounds.md#to-download) are there.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-094](../software-requirements-specification.md#proposed-fr-094) | **1** Loader for recordings in `src/audio/`, entries in `src/content/`, seamless loops, size check, guide | Opus: timing and memory | – | Planned |
| FR-094 | **2** Cut, level and store the [chosen recordings](../assets/sources/ambient-sounds.md), list them in QUELLEN.md and the credits | Sonnet | Entries from a finished list | Planned |
| FR-094 | **3** Mix per place, engine steps inside and outside, bus and train | Opus | – | Planned |
| [FR-096](../software-requirements-specification.md#proposed-fr-096) | **4** Ground under the feet, echo, sounds at places, announcement, Pipo and the mustard grumble. Rain and times of day come later | Sonnet | Entries from a finished list | Planned |

| Test | How | Result |
|---|---|---|
| FR-094 | The checks of the requirement on PC and phone, Adrian listens | Not tested yet |
| FR-096 | The checks of the requirement on PC and phone, Adrian listens | Not tested yet |
