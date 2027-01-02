# Plan 031: Haus des Döners

Status: requirement [FR-133](../software-requirements-specification.md#proposed-fr-133) **Confirmed** by Adrian on 2 January 2027. Figure: [the Döner man](../characters.md#doener-man).

| Stage | Content | Claude | Local model | Status |
|---|---|---|---|---|
| 1 Sample | Front with window and open door, room with counter, spit, board and seats, the man with one greeting (#1, #2, #3, #5 in part, #11, #12, #13) | Opus: cuts a measured wall open, new way to light a room | None, one single piece | Built, look confirmed by Adrian from the pictures |
| 2 Order | Choice of three, cutting, holding and eating the Döner, goodbye, all greetings (#5 to #9). Shares the hand with Glace and Kiosk Georg, so it starts after pull request 102 is merged | Sonnet: known parts of the Glace | None | Built on `preview-next-5`, which has the shared hand of pull request 102 |
| 3 Life | Guests at the tables and at the counter, sizzling, murmur, muffled lane (#4, #10) | Sonnet | None | After stage 2 |

## How it is built

- `world/places/doener/front.ts` cuts the opening out of the walls of the old town and draws frame, sill and pillar into the same batch. Dark walls behind the room belong to it too, so nothing shines through while the room is not loaded, and from afar there is no extra draw call.
- `world/places/doener/shop-room.ts` builds the room 60 m before the door and removes it beyond 90 m. Light is calculated once into the colours of the corners. Room, spit and glass are one draw call each, with one painted picture of 1024 x 1024 pixels.
- The floor is a strip in the map of levels ([level-map.ts](../../src/domain/levels/level-map.ts)) like in the underpasses. That also keeps the camera below the ceiling. Furniture is listed in `layout.ts`.
- Voice: `tools/build_voices.py`, voice thorsten_low (CC0 recordings) like Köbi and Mirko.

## Tests of the sample

| Test | How | Result |
|---|---|---|
| FR-133 #1, #3 | Pictures from the lane and from inside (Chromium with a software renderer) | Seen in the cloud, Adrian has not compared yet |
| FR-133 #2 | `tools/test.sh doener`: walk in with the key W, read the greeting, walk out again | Browser test `doener` passed in the cloud, PC and phone size. To the back of the room only checked by pictures |
| FR-133 #5, one greeting | Unit test `doener.test.ts`, bubble seen in the browser | Passed |
| FR-133 #11, draw calls | Count with and without the room | Before the shop: room 4 of 544, the man 13 (only nearer than 30 m). Beyond 90 m: none for the room |
| FR-133 #11, speed and memory | `tools/test.sh speed` and `memory` on the PC | Not tested yet |
| FR-133 #12 | Review: invented man, lettering as text, no logo, no prices | Fulfilled |
| FR-133 #13 | `tools/test.sh years` | Passed in the cloud, PC size |
| Glace still works | `tools/test.sh glace` | First visit fails in the cloud: the offer does not come back within 60 s. The same test fails the same way without this change (commit 003962f), so it has to be checked on the PC |
| Voice | Adrian listens | Not tested yet |

## Order and eating

- `domain/people/shop-host.ts` decides what the man says, `domain/people/doener-order.ts` the 3.4 seconds from the order to the hand.
- `app/people/player-hand.ts` holds what the player eats, for the kiosks and the Döner. On the loaded models of Saba and Ueli the thing hangs in the palm. Before, Glace and Kiosk Georg were not seen with these models, because only the unseen simple arm held them.
- On a phone the room is built 32 m before the door and removed at 45 m, with a picture of 512 pixels. Room, face of the man and voices are freed then.
- The browser tests let the time of the player pass at once (`passTime`), because 28 seconds of eating take minutes without a graphics card.

| Test | How | Result |
|---|---|---|
| FR-133 #5, #9 | Unit tests: once per visit, never the same greeting twice in a row, goodbye also without an order, «Chef» and a voice for every line | Passed |
| FR-133 #6, #7 | `tools/test.sh doener` | Passed in the cloud, PC and phone size. The PC run used a small picture of 640 x 400 |
| FR-133 #8 | Unit tests of hand and order, browser test, pictures | Passed. Water and vehicles end it by the rule of the Glace, tested there |
| Kiosks still work | `tools/test.sh glace` | Every test passed in the cloud, but not all in one run: starting the game sometimes took longer than the limit there |
| FR-133 #11, memory | Phone size, measured 60 m before, at the shop and 60 m away again | 670, 683 and 688 MB, limit 850. The long tour of `memory` was not run |
| FR-133 #11, speed | `tools/test.sh speed` on the PC | Not tested yet |
| FR-133 #10, #4 | Sounds and guests | Not built |
| Voices | Adrian listens to the twelve lines | Not tested yet, also not by speech recognition |
