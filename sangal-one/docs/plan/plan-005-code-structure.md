# Plan 005: Code structure

Status: **In progress**. Adrian approved the rebuild with TypeScript on 2 January 2027. Stages 1 to 5 are done and live, stage 6 is left. It replaces stage 6 of that plan and comes before [plan-004](plan-004-events.md).

Requirements: [NFR-009](../software-requirements-specification.md#nfr-009), [NFR-010](../software-requirements-specification.md#nfr-010), [NFR-011](../software-requirements-specification.md#nfr-011), [NFR-013](../software-requirements-specification.md#nfr-013), [NFR-014](../software-requirements-specification.md#nfr-014).

## Why

The game grew out of a single HTML file. That file was cut into pieces, but it never got a real structure. State on 2 January 2027:

| Problem | Today | Consequence |
|---|---|---|
| No modules | 70 classic scripts share one global scope, in a fixed order in `boot.js` | Two files with the same name for a function break each other. Nobody sees what a file needs |
| Unreadable lines | 1,746 of 6,971 lines are longer than 160 characters, many statements per line | Changes are hard to review |
| Mixed concerns | Shops, colours and positions stand between rules and drawing | A new shop means changing program code |
| No safety net | No types, no linter, no automated tests, no build | Mistakes only show up in the running game |
| Library as a copy | Three.js is a file in `js/vendor/` | Updates by hand |

## Target

- **TypeScript**, strict, with ES modules. Every file states what it imports and exports.
- **Vite** for development and build, **Three.js** as an npm package. The version stays the same during the change.
- **ESLint** and **Prettier** decide on style. **Vitest** tests the logic, **Playwright** compares pictures.
- **Content in JSON** with a TypeScript type and a check in the build. A missing field or an unknown value such as `"interior": "bake"` stops the build. Large measured data stays binary as today.
- Hosting stays static: nginx serves the folder `dist/` instead of `src/`.

```text
sangal-one/
├── index.html
├── package.json, tsconfig.json, vite.config.ts, eslint.config.js
├── public/data/            measured terrain and buildings, loaded per tile
├── src/
│   ├── main.ts             entry point
│   ├── app/                start, game loop, connects everything else
│   ├── content/            JSON: shops, places, hotspots, lines, timetables
│   │   └── types.ts        one type per kind of content
│   ├── domain/             rules without Three.js and without the browser
│   │   ├── movement/       walking, collisions
│   │   ├── traffic/        vehicles, buses, railway, scooters
│   │   ├── people/         moods, chases, conversations
│   │   └── city/           coordinates, streets, tiles, search
│   ├── world/              everything that is drawn with Three.js
│   │   ├── rendering/      renderer, quality levels, merging of meshes
│   │   ├── building-kit/   walls, windows, roofs, shop fronts, signs
│   │   ├── places/         one folder per place, for example market-square/
│   │   ├── people/
│   │   └── vehicles/
│   ├── audio/              radio, voices, sounds
│   ├── ui/                 start screen, menus, map, controls, styles
│   └── shared/             small helpers such as distance and random numbers
├── tests/                  unit/ and pictures/
└── tools/                  data preparation
```

The station underpass is the model for every other part: content in `content/2027/underpasses.json`, rules without Three.js in `domain/underpass/` and `domain/levels/`, drawing in `world/places/underpass/` with one file per kind of thing and one entry function that returns a `Group`, shared tools in `world/building-kit/`.

## Allowed dependencies

| Folder | May import |
|---|---|
| `shared` | nothing else |
| `content` | nothing else |
| `domain` | `shared`, types of `content` |
| `world` | `domain`, `content`, `shared`, Three.js |
| `audio` | `domain`, `content`, `shared` |
| `ui` | `domain`, `content`, `shared` |
| `app` | everything |

`world`, `audio` and `ui` do not know each other. `app` connects them: the logic reports an event such as "Wurst-Trudi starts chase", and the figure, the voice and the bubble react to it. The linter checks these rules, circular imports and the code rules. A violation stops the build.

Shared state such as the position of the player lives in one typed `GameState` object that is passed on. There are no global variables.

## Stages

The game keeps running after every stage and looks the same. Every stage is its own pull request. The live version only changes after Adrian has seen the result in the preview.

| Stage | What | Done when |
|---|---|---|
| **1 Safety net** (done) | Twenty fixed views as reference pictures, regression for PC and emulated phone, frame rates | Two runs of the old code give the same pictures |
| **2 Tools** (done) | npm, Vite, TypeScript, linter, formatter, build in Docker, Three.js from npm. Format everything once | The built game looks like the old one |
| **3 Modules** (done) | Every script becomes a module with imports and exports, the list in `boot.js` and all globals disappear. Code stays JavaScript | The linter finds no undefined names. No circular imports, except between types in `src/app/parts/` |
| **4 One place as a model** (done) | Station underpass completely in the new form: JSON, types, small functions, tests | It passes all checks and looks the same. Adrian can look at it, the work goes on meanwhile |
| **5 Domain by domain** (done) | The former scripts become the module of the year 2027 ([ADR 0020](../adr/0020-one-module-per-year.md)). `shared`, `domain`, `world`, `people`, `traffic`, `audio`, `ui` to strict TypeScript, content to JSON. Independent folders in parallel. Glimmer 1.5 converts lists to JSON, the compiler and a script check them | No JavaScript left in `src/`, dependency rules active, also between the years |
| **6 Finish** | Architecture document, README and preview script updated, old files removed. Guides for new things in `docs/guides/` and templates for requirement, decision and plan (see below) | All checks run with one command, Glimmer 1.5 has added something new with the guide alone |

**Tests belong to every part:** whoever converts or builds a part adds its unit tests and, where it can be seen or played, a browser test. Glimmer 1.5 writes similar cases after a pattern, Claude writes the frame and checks that a planted mistake makes the tests fail ([findings](../glimmer-findings.md)).

### Parts of stage 5

Every part owns its former scripts and works in its own copy. Fixed between the parts:

- A former script becomes a thin adapter. It keeps its exported names and `setup()`, builds the new code and hands in what that needs. So the other former scripts and the tests keep working until the last part is done.
- New code never imports the former scripts. What it needs from the running game comes in through an interface, as in `app/phone/game-world.ts`. Random numbers come in as a function, the order of calls stays.
- Content of a year goes to `content/2027/` with a schema and is listed in `years/2027/index.ts` and `years/city-year.ts`.
- `createX` returns something, `drawX` adds to a batch, `paintX` paints on a canvas, `isX` is true or false.
- Before the change a fingerprint of the old geometry is taken (positions, colours, materials, order) and compared afterwards.

| Part | Former scripts | New folders | After | State |
|---|---|---|---|---|
| Underpass | `city/decks.js` (underpasses) | `domain/levels`, `domain/underpass`, `world/building-kit`, `world/places/underpass` | | Done |
| Sound | `audio/*` | `domain/audio`, `audio`, `app/audio` | | Done |
| Menus and controls | `ui/*` | `ui`, `app` | | Done |
| Rail and bus | `traffic/railway*.js`, `bus-*.js` | `domain/transit`, `world/vehicles`, `content/2027` | | Done |
| Road traffic | `traffic/vehicles.js`, `traffic.js`, `district-life.js`, `scooters.js` | `domain/traffic`, `world/vehicles` | | Done, built in the cloud |
| People | `people/*` | `domain/people`, `domain/chase`, `world/people` | | Done |
| City kit | `core/*`, `city/*.js`, `old-town/houses.js` | `world/rendering`, `world/building-kit`, `world/city`, `domain/city` | | Done |
| Old town, west and market | `old-town/market*.js`, `multergasse.js`, `houses-*.js` | `world/places/old-town` | City kit | Done, built in the cloud |
| Old town, east and abbey | `old-town/graben.js`, `abbey.js`, `oldtown-details.js` | `world/places/old-town` | City kit | Done, built in the cloud |
| Places in the valley | `places/station.js`, `neumarkt.js`, `blumenbergplatz.js`, `grabenhalle.js`, `lounge.js`, `centre.js` | `world/places` | City kit | Done, built in the cloud |
| Places around the city | `places/south.js`, `stadium.js`, `muehlegg.js`, `university.js`, `churches.js`, `places.js`, `hospital.js`, `olma.js`, `espenmoos.js`, `city-park.js` | `world/places` | City kit | Done, built in the cloud |
| Start of the game | `setup-all.js`, adapters | `app`, `app/parts`, `years/2027` | all | Done |

**How the parts meet:** `src/app/parts/parts.ts` lists all parts of the running game. No part imports another one. It reaches it with `parts.<name>` and only inside functions, because `setup-all.ts` fills the list first and then calls every `setup()` in a fixed order.

### Guides for new things (stage 6)

Adrian and Claude define and prepare, a local model builds. So a finished specification contains everything that is needed to build: the texts word for word, all values, the file, the name of the entry and the expected result of the check. What is not in it is not guessed but asked.

| Guide | Kind of work | Files |
|---|---|---|
| Shop, sign | One entry of content | `content/2027/*.json` |
| Sentence, voice | One entry and one line for the voice | `content/2027/*.json`, `tools/build_voices.py` |
| Phone contact | One entry, known figure | `content/2027/phone.json` |
| Stand, hotspot, start place | One entry with a position | `content/2027/*.json` |
| Vehicle type | One entry, one drawing function after an example | `content/2027/`, `world/vehicles/` |
| Place | One folder after the model of the underpass | `content/2027/`, `world/places/` |

The first two are ready: [sentence](../guides/sentence.md) and [hotspot](../guides/hotspot.md), see [all guides](../guides/README.md).

Each guide fits on one page: which files, one complete example, allowed values, the check. `tools/node.sh npm run check` names file, entry and reason in plain words when something is wrong. At the end Glimmer 1.5 adds one new thing of each of the first four kinds with guide and specification only. The result goes into the [findings](../glimmer-findings.md), what fails improves the guide.

**When to test:** while a part is being converted, compiler, linter, folder rules and build are enough. When it is finished, its requirements are checked once with the tests that belong to it. All browser tests and the check of the public address run before the live version changes. Two copies can be tested at the same time with `GAME_PORT=4176 tools/test.sh …`.

**Comparison:** content that moves to JSON is compared with the original by a script, value by value. Pictures are compared with fixed time, weather and random numbers. Small differences are looked at, not ignored.

## Effort and risks

Rough guess: one working day of Claude, including tests. Writing the roughly 860 KB of own code again is the smaller part, comparing and correcting is the larger one. Measured with the underpass: 15 minutes for 1700 lines until the geometry was identical, one hour with all tests, of which most was waiting for a free browser. At this speed stage 5 takes 4 to 6 hours with four parts at the same time.

| Risk | Answer |
|---|---|
| The order of the scripts matters today, modules change it | Stage 3 turns hidden work at load time into functions that `app` calls in a fixed order |
| Speed on phones drops | Frame rates are measured after every stage |
| New places are built at the same time in the old form | No new packages start in the old form. Station, hospital, stadium and Drei Weieren are then built directly in the new form |
| A large change hides mistakes | Formatting, modules and content never change in the same pull request |

## Tests

| Test | How | Result |
|---|---|---|
| NFR-009 | `tools/node.sh npm run check`: types, linter, format, folder rules, unit tests, build | Passed, 2 January 2027 |
| NFR-009 | `tools/test.sh pictures`: twenty views before and after every stage | Stage 3 passed: at most 2.3 % of the pixels differ, caused by people and trains |
| NFR-001, NFR-002 | `tools/test.sh speed`: frame rate, draw calls and triangles at six places | Passed, 60 frames per second on PC and emulated phone |
| NFR-010 | `tools/test.sh`: all browser tests | 136 checks in about 5 minutes. First run found hotspots that landed up to 76 m away, corrected |
| NFR-010 | Planted mistakes must be noticed | Noticed: missing file, place not kept, painted pictures not freed, walking through walls, jump 40 m off, script error. A changed default paint was not noticed, the comparison of pictures is stricter since then, to be tried again |
| FR-069 | `tools/test.sh phone`: call all five contacts, accept and refuse, keys, empty list of jobs. Unit tests for call, visit and ways | Passed on PC and emulated phone. First run found visitors who walked around a whole block, corrected |
| FR-052 | `tools/test.sh pipo`: come near twice | Passed |
| NFR-013 | `tools/test.sh years`: only the files of 2027 are loaded and nothing of another year. `npm run layers` and the linter stop imports between years and questions about the year. The comparison with the scene of 1910 comes with that year | Passed, PC and phone view |
| NFR-011 | `tools/test.sh memory`: two tours with eight jumps | Phone 576 MB at the start, at most 728 MB (before the correction 1,098 and 1,337 MB). Adrian tested on an iPhone 15 Pro: better |
| NFR-011 | `tools/test.sh session`: interruption while playing, during a jump and after losing the graphics card | Passed |
| NFR-014 | Glimmer 1.5 adds a shop, a sentence, a contact and a stand from a finished specification and the guide, without help | Not tested yet, stage 6 |
| FR-070 | `tools/test.sh football`: both greet, pass to the player, shot with result, both marked as a parody. Unit tests for ball, keeper, passer and aim | Passed on PC and emulated phone. Nobody has played it by hand yet |
| NFR-009 | Old and new sound rendered and compared sample by sample: walking, driving, all six stations | Largest difference 1.5e-5, in one helper 4.7e-4 for 2 ms |

## Sample first

Only the added wish has a new look: the phone at the bottom right on one screen size, before the other sizes are adjusted. The conversion itself changes no look. Adrian confirms the look in the preview ([rule](README.md#sample-first)).

## Added wish: phone at the bottom right

Confirmed by Adrian on 2 January 2027: [change of FR-069](../software-requirements-specification.md#proposed-fr-069-bottom-right). Starts after the conversion. Model: Sonnet, simple controls.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| [FR-069](../software-requirements-specification.md#proposed-fr-069-bottom-right) | Pocket and slide-in in `phone.css`, arrow up in `phone-keys.ts`, walking and driving without arrow keys in `src/app/parts/core/loop.ts`, `src/app/parts/traffic/scooters.ts` and `src/app/parts/audio/sound.ts`, texts in `controls.json`, `tests/browser/phone.spec.ts` | Sonnet, small and clearly described | None | Done |

| Test | How | Result |
|---|---|---|
| FR-069 change, points 1 to 7 | `phone.spec` on PC 1280x720 and 1000 wide and on an emulated phone, sideways and upright, in a cloud browser without graphics card; unit test of the key overview | Fulfilled. Real phone and full browser run still open |
