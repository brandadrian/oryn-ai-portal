# Plan 029: hotspots as in reality

Requirement: [FR-131](../software-requirements-specification.md#proposed-fr-131), confirmed by Adrian on 2 January 2027. Each place is one pull request. Waaghaus and the stop roof at Bohl are the sample: show them to Adrian before the other places are built.

Model: Sonnet, as Adrian wished on 2 January 2027. Nothing is built yet.

## Rules for all packages

- No new pictures (textures): a phone uses 849 of 850 MB. Use bodies and existing materials.
- Few draw calls: use `site.lumps` with the group names that exist (`waag`, `bohl`, `draht`) and `face.part`.
- The number of calls of the shared `random` must not change, otherwise the rest of the city looks different.
- The parts `part` and `trim` are centred on their place. The comment in `part-catalog.ts` that says otherwise is wrong.
- Photos are only looked at and listed in [photo-references.md](../assets/sources/photo-references.md). No logos, no advertising.

## Stage 1: Waaghaus and stop Bohl (sample)

Compared with five photos of Wikimedia Commons, all listed in photo-references.md: "St. Gallen SG - Waaghaus - 01", "Tango 4011 Waaghaus", "Waaghaus St. Gallen 2024-02-25 01", "Waaghaus St. Gallen 3", and one photo of the train at Marktplatz Bohl from 2026.

Good already, stays: stepped gables, turret with onion, clock, shutters and arched windows of the west gable, ribs and glass of the stop roof, ticket machines, displays.

All files are in `src/world/places/old-town/market-square/`.

| # | Seen on the photos, missing today | Package | Files | Status |
|---:|---|---|---|---|
| 1 | The big arches of the gate are about 40 cm deep with a wide ring of rough grey stones. Inside is a wall of grey doors with small panes in the upper half. | Glass and door go back by 0.35 m, a reveal on both sides and above, a ring of single stones, two door leaves with a bar and handles | `waaghaus-gables.ts`, `window-parts.ts` (`drawRoundDoor`) | Planned |
| 2 | All square windows have a dark grille of bars, 4 by 4 panes, in a grey stone frame. | Grille of thin bars in front of the glass, frame with a sill | `waaghaus.ts` (`drawLongSides`), `waaghaus-gables.ts` (`drawGableWindow`) | Planned |
| 3 | Shutters are grey wood with two iron bands and hooks. | Bands and hooks on the shutters of the long sides too | `window-parts.ts` (`drawShutters`) | Planned |
| 4 | The clock has a green ground, golden figures and a golden sun in the middle, and red only in the corners. Today red is stronger than green. | Change colours in the same picture of 512 by 512, same size. A raised frame of gold around it | `waaghaus-clock.ts`, `waaghaus-gables.ts` (`drawClockAndCrest`) | Planned |
| 5 | Down pipe and gutter at the long sides, a rough base | Pipe, gutter and base stones, see `rough-stones.ts` of the station as a pattern | `waaghaus.ts` | Planned |
| 6 | The stop roof leans on white curved ribs. Long benches stand below it. | Benches with slats and arm rests in place of the plain board, feet plates at the ribs, a round end at the big arch | `stop-roof.ts` (`drawPanel`, `drawEnds`) | Planned |
| 7 | Overhead wires hang on cross wires with insulators and droppers. Lamps hang on wires above the square. | Droppers from the cross wire to both contact wires, insulators near both ends. The cross wires are `SPANS` | `tracks.ts` (`drawWires`), better in a new file `wires.ts` | Planned |
| 8 | People wait under the roof. | At least 8 on a PC and 4 on a phone who stand or sit below the roof and look to the track | See below | Planned |

Waiting people: `PlaceCrowds` in `src/app/people/place-crowds.ts` takes `WaitingGroup`s (`src/world/places/station/waiting-groups.ts`). The station gives its groups in `src/app/parts/city/places/station.ts` (`peopleOnPlatforms`). Add one group for the stop with places between x = -36 and -6, 0.6 to 2.5 m in front of the windbreak, as content with named fields. The people of place "Bohl" in `people.json` (30 on a PC, 14 on a phone) already stand nearby: take 8 and 4 away from these numbers, so that the speed stays the same.

| Test | How | Result |
|---|---|---|
| FR-131 1 | Unit test: bars lie in front of the glass, the door lies behind its ring, no bench in the open middle of the windbreak (fields 15 to 18) | Not tested yet |
| FR-131 1 | Unit test: 8 and 4 waiting people, below the roof, not on the track, apart from each other | Not tested yet |
| FR-131 1 | Separate picture before and after, from the square and at the stop | Before pictures exist |
| FR-131 8 | `tools/test.sh speed` and `memory` at Bohl on the Linux PC | Not tested yet |

## Next stages

One stage for each place, each with at least three photos first: Spisergasse, Multergasse and Vadian, Broderbrunnen, Klosterplatz and Karlstor, Blumenbergplatz. The table of FR-131 says what is missing. Not compared with photos yet: Klosterplatz and Blumenbergplatz.
