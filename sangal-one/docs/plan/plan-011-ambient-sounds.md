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

## Preparation (2 January 2027)

Written before any code. Building waits for the conversion of [plan-005](plan-005-code-structure.md).

**Licences:** the 9 files on the branch `sounds-recordings` match author and licence in the [source list](../assets/sources/ambient-sounds.md). 7 are CC0, 2 are CC BY 4.0 (`stadium-cheering`, `terrace-crowd`) and need a credit in the game. 8 files of the download list are still missing: 154758, 343424, 110129, 396811, 205748, 884063, 390120, 662575.

### Interfaces

| Part | Where | What |
|---|---|---|
| Files | `public/assets/sounds/2027/` | MP3, mono, 44.1 kHz, 96 kbit/s. 1910 gets its own folder |
| Entries | `recordings` in `src/content/2027/sounds.json`, schema in `src/content/schemas/sounds.ts` | Per name: `file`, `play` (`loop`, `shot`, `pass`), `gain`, optional `x`, `z`, `range` for a sound with a place |
| Loader | `src/audio/recordings.ts`, like `voices.ts` | Loads when first needed, gives nothing back if a file fails, frees files that are far away |
| Loop | same folder | Two sources that cross-fade for 2 s, each from a random start |
| Output | `effectsBus` of `Studio` | So the volume «city» applies. The generated sound is silent only while its recording is loaded |

### Levels

Files are brought to -23 LUFS with peaks at most -3 dBFS, single sounds (steps, tram) by their peak. `gain` in the entry then sets how loud it is in the game. The values are a start, nobody has listened yet.

| File | Measured now | Use | Cut to | `gain` |
|---|---:|---|---|---:|
| `car-inside-drive` | -32.2 LUFS | Inside the car | 3 loops of 8 s: idle, slow, fast | 0.12 |
| `birds-garden` | -28.8 LUFS | Park | 30 s loop | 0.08 |
| `fountain-small` | -30.2 LUFS | Fountains, range 20 m | 10 s loop | 0.15 |
| `restaurant-crowd` | -23.8 LUFS | Later, indoors | 30 s loop | 0.08 |
| `terrace-crowd` | -31.2 LUFS | Terraces, only if no French word is understood | 30 s loop | 0.08 |
| `sausages-sizzling` | -23.0 LUFS | Wurst-Trudi, range 10 m | 12 s loop | 0.12 |
| `stadium-cheering` | -14.1 LUFS | Stadium, from far | whole, 12 s | 0.15 |
| `steps-gravel` | -27.7 LUFS | Each step on gravel | 4 single steps | 0.1 |
| `tram-pass-by` | -26.1 LUFS | Passing train | 15 s | 0.25 |

The car recording must be cut: whole, it takes about 51 MB of memory, more than the 40 MB of [FR-094](../software-requirements-specification.md#proposed-fr-094). The cuts above take about 30 MB together, if all were loaded at once.
