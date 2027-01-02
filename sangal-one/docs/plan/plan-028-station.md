# Plan 028: station as in reality

Requirement: [FR-130](../software-requirements-specification.md#proposed-fr-130), confirmed by Adrian on 2 January 2027. Platform 1 is the sample. Adrian confirmed its look on 2 January 2027, so the next stages follow in the same style.

Model for all stages: Opus, because the platforms change the ground that people walk on. Glimmer 1.5 has no part in stage 1.

## Stage 1: platform 1 (sample)

| Spec | Package | Status |
|---|---|---|
| FR-130 1 | Raised platform with slope, edge, wall, ribs for the blind and asphalt (`platform-slab.ts`, `platform-slab-view.ts`, `platform-pictures.ts`) | Built |
| FR-130 2 | Steel columns of the hall and of platform 1, roof of boards on beams with joists, gutter and lamps (`steel-column.ts`, `platform-roof.ts`) | Built |
| FR-130 5 | Benches, bins, ticket machines, posters, sector letters and loudspeakers as content `platformThings` (`platform-things.ts`) | Built, railings come with stage 3 |
| FR-130 6 | 12 waiting people on a PC, 5 on a phone, content `waiting` (`waiting.ts`, `waiting-groups.ts`, `suitcase.ts`) | Built |

The heights of the platform in `station.json` (`slabs`) follow the real terrain: each line is place along the tracks, foot of the slope and top. The ground there goes up and down by 0.6 m, so the top is a smooth line above it.

Builds on the lively places of [plan-022](plan-022-lively-places.md) and on the corrected signs.

Decided on the way, open to change:

- The order A to F of the sector letters is assumed, the photos only show that the letters exist.
- Places of benches, bins and machines are invented, only their kind comes from photos.
- The white ribs lie between the columns and the edge, because the columns of the game stand close to the edge.

| Test | How | Result |
|---|---|---|
| FR-130 1, 11 | `station-platform.test.ts`: above the real ground everywhere, walked on where it is drawn, stairs stay open | Passed |
| FR-130 5, 13 | `station-platform.test.ts`: signs are not mirrored; content check | Passed |
| FR-130 6 | `station-platform.test.ts`: numbers, distance, behind the white ribs | Passed |
| FR-130 1, 2, 5 | Separate picture of the platform without the rest of the city, before and after | Looked at |
| FR-130 1 to 6 | Adrian looks at the separate picture | "Ui das ist schön" |
| FR-130 1 to 6 | Picture in the game | Not tested yet |
| FR-130 12 | `tools/test.sh speed` and `memory` at the station. In the separate picture the drawn objects grew from 28 to 39 over all tiles | Not tested yet |

## Stage 2: all platforms, hall and tracks

| Spec | Package | Status |
|---|---|---|
| FR-130 1 | Platforms 2/3, 4/5 and 6/7 raised, with two edges, white ribs and guide lines. The middle stays open at the nine stairs and ramps. Content `islands` (`platform-island.ts`, `platform-slab-view.ts`) | Built |
| FR-130 2 | Roofs of 4/5 and 6/7 like the roof of platform 1, one drawing for all (`platform-roof.ts`, `platform-roofs.ts`) | Built |
| FR-130 3 | Hall: glass lantern on the ridge, ceiling of boards, lattice in the arches (`train-hall.ts`) | Built |
| FR-130 4 | Ballast, sleepers and rails that follow the ground (`track-bed.ts`), lattice masts (`lattice-mast.ts`), insulators (`overhead.ts`), seven signals as content `signals` (`signals.ts`) | Built |
| FR-130 5 | Benches back to back, bins, posters, letters of the sectors and loudspeakers on all platforms; the simple furniture is gone. Signs outside the roofs stand on posts instead of hanging in the air (`sign-support.ts`) | Built |
| FR-130 6 | 24 more people on a PC, 12 on a phone, for both tracks of a platform | Built |

Decided on the way, open to change:

- East of along -60 the ground below platforms 6/7 rises by about one metre. The platform follows it there, so its edge is low at that end.
- The signals always show red. Their places are assumed, the kind comes from photos.
- The track of platform 7 ends at along -61, as in the map data.
- The ballast is part of the picture of the platforms, which keeps its size. So it costs no memory for pictures and no draw call of its own where both are drawn.
- A phone has no memory left. The new shapes need about 1.2 MB, so the signs of the underpasses are painted at half size on phones. Each of the about 20 signs saves 0.5 MB.

| Test | How | Result |
|---|---|---|
| FR-130 1, 11 | `station-platform.test.ts`: above the real ground everywhere, at least 28 cm above the track except at the east end of 6/7, walked on from edge to edge, stairs open with a way past them | Passed |
| FR-130 4 | `station-track-bed.test.ts`: ballast above the ground and below the rails, sleepers without a jump, gauge. `station-platform.test.ts`: signals stand clear of platforms and tracks | Passed |
| FR-130 5 | `station-platform.test.ts`: nothing stands in the stairs or on the white lines, signs are not mirrored | Passed |
| FR-130 6 | `station-platform.test.ts`: numbers, distance, behind the white ribs, they look to their track | Passed |
| FR-130 1 to 5 | Separate picture of the station without the rest of the city, before and after | Looked at |
| FR-130 1 to 6 | Picture in the game | Not tested yet |
| FR-130 12 | `tools/test.sh speed` and `memory` at the station. In the separate picture the drawn objects grew from 41 to 44 over all tiles | Not tested yet |

## Stage 3: underpasses and Bahnhofplatz

| Spec | Package | Status |
|---|---|---|
| FR-130 7 | Railings with bars around the stairs to the platforms, handrails with holders, a light strip on every step, tiles on the walls (`parapets.ts`, `ways.ts`, `stairs.ts`, `materials.ts` of the underpass). The signs and lamps existed already | Built |
| FR-130 1, 7 | Stairs and ramps end at the height of the raised platforms. The platform closes up to the railing on both sides (content `gaps`, `top`, `edgeHeight`) | Built |
| FR-130 8 | Bus stops: milky glass on white ribs, steel pillars, glass screens, benches, displays with real lines and a letter for each stop. Content `busStops` (`bus-roof.ts`) | Built |
| FR-130 8 | Benches, bins, slim lamps, info stele and pits around the trees. Content `squareThings` (`square-things.ts`, `thing-place.ts`) | Built |

Decided on the way, open to change:

- No new pictures, because a phone has no memory left: displays and stele use free space in the picture of the platform signs. The shapes need 0.7 MB more, which the smaller signs of stage 2 cover.
- The displays show lines and destinations of [buses.json](../../src/content/2027/buses.json) without times, because times belong to FR-105. Which lines stop where and the letters A to D are assumed.
- The market stall at the entrance came with stage 4, as the chestnut stand of FR-137 was put off.
- The slab joints and kerbs of the square existed already and stay.

| Test | How | Result |
|---|---|---|
| FR-130 7, 11 | `station-square.test.ts`: all nine ways end at the height of their platform, no gap beside the railings, no post in the stairs | Passed |
| FR-130 8, 13 | `station-square.test.ts`: the lines exist with their colours, signs do not cover each other, things keep apart | Passed |
| FR-130 7, 8 | Separate picture of the station with its underpasses, before and after | Looked at |
| FR-130 7, 8 | Picture in the game, walk from the square to platform 1 | Not tested yet |
| FR-130 12 | `tools/test.sh speed` and `memory`. In the separate picture the drawn objects grew from 50 to 51 | Not tested yet |

## Stage 4: station building, Hauptpost, Rathaus and glass cube

| Spec | Package | Status |
|---|---|---|
| FR-130 9 | Oak doors with glass, a window above, brass handles and a frame (`portal-door.ts`). Lanterns beside the doors. Window frames stand 20 to 24 cm in front of the glass (`wall-plane.ts`) | Built |
| FR-130 9 | Rough stones at the base with uneven depth, on the Hauptpost up to the first cornice (`rough-stones.ts`) | Built |
| FR-130 9 | SBB CFF FFS as plain raised letters on the station building and on the cube (`raised-letters.ts`, content `labels.operator`) | Built |
| FR-130 10 | Rathaus: mullions and floor bands on every joint of the glass, ledges and fins on the podium, more reflection, entrance with six glass doors, canopy and name (`town-hall.ts`) | Built |
| FR-130 10 | Cube: 210 single panels of milky glass that lean over each other, open joints, clamps. Each mark of the binary clock fits one panel (`arrival-hall.ts`) | Built |
| FR-130 8 | Wooden stall at the entrance, with a drum and chestnuts. FR-137 puts its seller there later. Content `squareThings` (`market-stall.ts`) | Built |

Decided on the way, open to change:

- No new pictures. The picture of the Rathaus tower is now half as fine, as the joints are bodies close by. That saves about 2 MB, the new shapes need about 0.3 MB.
- The letters are made of straight strokes, without the SBB logo.
- The places of the entrances of Rathaus (long side to the bus stops) and Hauptpost (second arch from each end of the main front) are assumed.

| Test | How | Result |
|---|---|---|
| FR-130 9, 10 | `station-buildings.test.ts`: stones leave doors and windows free and do not overlap, every letter can be drawn, frames stand in front of the glass, the cube is closed by its panels | Passed |
| FR-130 9, 10 | Separate picture from about 10 m, before and after | Looked at |
| FR-130 9, 10 | Picture in the game | Not tested yet |
| FR-130 12 | `tools/test.sh speed` and `memory`. In the separate picture the drawn objects grew from 88 to 96 over all tiles | Not tested yet |
