# Plan 038: Real dialect recordings

Status: **Confirmed** by Adrian on 2 January 2027 ([FR-141](../software-requirements-specification.md#proposed-fr-141)). Not started, it waits for preview 6.

The clips are kept outside the repository until package 1. 37 of the 47 are used now, 5 wait for OLMA and match day, 5 are left out because their meaning is unclear.

| Spec | Package | Claude | Local model | Status |
|---|---|---|---|---|
| [FR-141](../software-requirements-specification.md#proposed-fr-141) points 1, 9 | **1** Files: convert the 37 clips to MP3 (mono, 24 kHz, 40 kb/s, loudness of the other voices, no metadata), source and consent in `QUELLEN.md` | Haiku | – | Planned |
| [FR-141](../software-requirements-specification.md#proposed-fr-141) points 5, 7 | **2** Pitch: `src/audio/voices.ts` plays a voice at a given pitch, every figure gets a fixed one from its seed | Sonnet | – | Planned |
| [FR-141](../software-requirements-specification.md#proposed-fr-141) points 3, 4 | **3** Walti: new lines in `mustard.json` and `voices.json`, a line after buying without mustard, generated sentences dropped | Sonnet | – | Planned |
| [FR-141](../software-requirements-specification.md#proposed-fr-141) points 2, 6, 10 | **4** Passers-by: rules for greeting, leaving, staring and horn, random choice without repeats, speech bubble | Sonnet | – | Planned |
| [FR-141](../software-requirements-specification.md#proposed-fr-141) point 8 | **5** Spectator at Espenmoos with comments on start, goal and miss | Sonnet | – | Planned |
| FR-059, FR-067, FR-102 | **6** Adjust these requirements and the profile of Walti | Haiku | – | Planned |

Order: 1 and 2 first, then 3 as a sample that Adrian hears. 4 and 5 follow after Adrian's yes to the sample, 6 goes along with the code it describes.

| Risk | Answer |
|---|---|
| The wording is only known from the file names | Adrian checks the text of every speech bubble in the sample |
| A changed pitch also changes the speed and can sound unnatural | At most two semitones, Adrian listens. If it is not good enough, a smaller range |
| The same voice is recognised everywhere | Long pauses, no repeats, never two at the same time |

| Test | How | Result |
|---|---|---|
| Points 1, 9 | Unit test: every line has its file, no unused file. Measure loudness, check that no metadata is left | Not tested yet |
| Points 2 to 7, 10 (rules) | Unit tests with fixed random numbers | Not tested yet |
| Point 8 | Unit test, picture | Not tested yet |
| Sound in the game on PC and phone | Browser tests `sound`, `trudi`, `football`, `play` | Not tested yet |
| Wording, pitch and frequency by ear | Adrian listens | Not tested yet |
