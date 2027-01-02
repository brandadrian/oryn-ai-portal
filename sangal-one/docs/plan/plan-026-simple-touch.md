# Plan 026: Simple touch controls

Status: **Built**, waits for the browser run on a real graphics card and for Adrian on his iPhone. [FR-127](../software-requirements-specification.md#proposed-fr-127) confirmed by Adrian on 2 January 2027, to be built at once. It builds on the style of [plan-017](plan-017-displays.md) part B ([pull request 103](https://github.com/brandadrian/oryn-ai-portal/pull/103)) and is merged after it.

| Spec | Package | Claude | Status |
|---|---|---|---|
| FR-127 1 | **1** Running at the edge of the joystick: `domain/controls/joystick.ts`, `ui/touch/joystick.ts` | Opus | Built |
| FR-127 2 to 5 | **2** Action button and two small buttons: `index.html`, `ui/touch/touch-controls.ts`, `touch.css` | Opus | Built |
| FR-127 6 | **3** Menu: `ui/touch/touch-menu.ts`, `app/parts/ui/touch-menu.ts` | Opus | Built |
| FR-127 7, 8 | **4** Places on the screen: `hud.css`, `touch.css` | Opus | Built |

The packages share files, so they are built one after the other.

## Tests

Run on 2 January 2027 with software rendering, at the size of an iPhone 15 Pro. A run on a real graphics card is still to come.

| Test | How | Result |
|---|---|---|
| FR-127 1 | Unit tests `controls`, `tools/test.sh touch` | Passed |
| FR-127 2, 3, 5, 6 | `tools/test.sh touch`, phone | Passed beside and in the car |
| FR-127 4 | Beside a bus and in it | Not tested yet, has no automatic test |
| FR-127 7 | Pictures, upright and across | Looked at, as in the sketch |
| FR-127 8 | `tools/test.sh` touch, hud, and the place of the phone in `phone` | Passed upright (393 x 659) and across (734 x 343) |
| FR-127 9 | `tools/test.sh` windows, menus, sound | Passed, except one sound test: no radio sound is heard with software rendering. It fails in the same way without this change |
| FR-127 9 | `tools/test.sh` phone calls | The first call was compared: it fails here in the same way without this change, the answers come too late. To be run again |
| FR-127 9 | `tools/test.sh` football, missions, bus, transit, play | Not run yet |
| Whole check | `npm run check` | Passed |
