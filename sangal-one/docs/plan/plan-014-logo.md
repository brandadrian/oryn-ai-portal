# plan-014 Logo

Implements [FR-114](../software-requirements-specification.md#proposed-fr-114). Draft A (two towers, dark) was chosen by Adrian on 2 January 2027 from four drafts.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| FR-114 | Logo files in `public/assets/logo/` and `docs/assets/images/logo.svg`, start screen, top left in the game, browser icon, app icon, README | Sonnet | none | Done |
| FR-114 point 3 | Logo on the loading screen | with [FR-092](../software-requirements-specification.md#proposed-fr-092) | none | Planned, part of the loading screen work |

## Tests

| Point | Test | Result on 2 January 2027 |
|---:|---|---|
| 1 | Adrian chooses from four drafts | Fulfilled |
| 2 | Sources listed, no coat of arms or foreign logo | Fulfilled, see [sources](../assets/sources/QUELLEN.md) |
| 3 | Start screen and top left on PC and phone | Open, needs a look in the running game |
| 4 | Tab icon and home screen icon | Files are in the build. Look in the browser and on the phone still open |
| 5 | README on GitHub, light and dark | Dark panel of its own, look on GitHub still open |
| 6 | Size | Fulfilled, the three SVG files together are about 15 KB |

`npm run check` passes (824 unit tests, build). Browser tests were not run.
