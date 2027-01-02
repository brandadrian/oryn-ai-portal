# Plan 022: Simple touch controls

Status: **In progress**. [FR-127](../software-requirements-specification.md#proposed-fr-127) confirmed by Adrian on 2 January 2027, to be built at once. It builds on the style of [plan-017](plan-017-displays.md) part B ([pull request 103](https://github.com/brandadrian/oryn-ai-portal/pull/103)) and is merged after it.

| Spec | Package | Claude | Status |
|---|---|---|---|
| FR-127 1 | **1** Running at the edge of the joystick: `domain/controls/joystick.ts`, `ui/touch/joystick.ts` | Opus | In progress |
| FR-127 2 to 5 | **2** Action button and two small buttons: `index.html`, `ui/touch/touch-controls.ts`, `touch.css` | Opus | In progress |
| FR-127 6 | **3** Menu: `ui/touch/touch-menu.ts`, `app/parts/ui/touch-menu.ts` | Opus | In progress |
| FR-127 7, 8 | **4** Places on the screen: `hud.css`, `touch.css` | Opus | In progress |

The packages share files, so they are built one after the other.

## Tests

| Test | How | Result |
|---|---|---|
| FR-127 1 | Unit tests `controls`, `tools/test.sh touch` | Not tested yet |
| FR-127 2 to 6 | `tools/test.sh touch`, phone | Not tested yet |
| FR-127 7, 8 | `tools/test.sh hud` and `phone`, upright and across | Not tested yet |
| FR-127 9 | `tools/test.sh` windows, menus, sound, football, play, missions | Not tested yet |
