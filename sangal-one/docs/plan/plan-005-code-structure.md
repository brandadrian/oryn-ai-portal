# Plan 005: Code structure

Status: **In progress**. Adrian approved the rebuild with TypeScript on 2 January 2027. It starts when the running packages of [plan-003](plan-003-city-details.md) are merged, replaces stage 6 of that plan and comes before [plan-004](plan-004-events.md).

Requirement: [NFR-009](../requirements/software-requirements-specification.md#nfr-009).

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

Example for content and its use:

```json
{ "name": "Brezelkönig", "signColor": "#f4efe4", "textColor": "#a8232e", "interior": "bakery" }
```

```ts
import shops from '../../../content/station-underpass.json'
import type { Shop } from '../../../content/types'
import { createShopFront } from '../../building-kit/shop-front'

export function createUnderpassShops(): Group {
  const group = new Group()
  for (const shop of shops as Shop[]) {
    group.add(createShopFront(shop))
  }
  return group
}
```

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

`world`, `audio` and `ui` do not know each other. `app` connects them: the logic reports an event such as "grandmother starts chase", and the figure, the voice and the bubble react to it. The linter checks these rules, circular imports and the code rules. A violation stops the build.

Shared state such as the position of the player lives in one typed `GameState` object that is passed on. There are no global variables.

## Stages

The game keeps running after every stage and looks the same. Every stage is its own pull request. The live version only changes after Adrian has seen the result in the preview.

| Stage | What | Done when |
|---|---|---|
| **1 Safety net** | Twenty fixed views as reference pictures, regression for PC and emulated phone, frame rates | Two runs of the old code give the same pictures |
| **2 Tools** | npm, Vite, TypeScript, linter, formatter, build in Docker, Three.js from npm. Format everything once | The built game looks like the old one |
| **3 Modules** | Every script becomes a module with imports and exports, the list in `boot.js` and all globals disappear. Code stays JavaScript | The linter finds no undefined names and no circular imports |
| **4 One place as a model** | Station underpass completely in the new form: JSON, types, small functions, tests | It passes all checks and looks the same. Adrian can look at it, the work goes on meanwhile |
| **5 Domain by domain** | `shared`, `domain`, `world`, `people`, `traffic`, `audio`, `ui` to strict TypeScript, content to JSON. Independent folders in parallel. Glimmer 1.5 converts lists to JSON, the compiler and a script check them | No JavaScript left in `src/`, dependency rules active |
| **6 Finish** | Architecture document, README and preview script updated, old files removed | All checks run with one command |

**Comparison:** content that moves to JSON is compared with the original by a script, value by value. Pictures are compared with fixed time, weather and random numbers. Small differences are looked at, not ignored.

## Effort and risks

Rough guess: one working day of Claude, including tests. Writing the roughly 860 KB of own code again is the smaller part, comparing and correcting is the larger one. Stage 4 gives a measured value, the estimate for stage 5 is corrected afterwards.

| Risk | Answer |
|---|---|
| The order of the scripts matters today, modules change it | Stage 3 turns hidden work at load time into functions that `app` calls in a fixed order |
| Speed on phones drops | Frame rates are measured after every stage |
| New places are built at the same time in the old form | No new packages start in the old form. Station, hospital, stadium and Drei Weieren are then built directly in the new form |
| A large change hides mistakes | Formatting, modules and content never change in the same pull request |

## Tests

| Test | How | Result |
|---|---|---|
| NFR-009 | One command runs types, linter, dependency rules, unit tests and build | Not tested yet |
| NFR-009 | Twenty views before and after every stage | Not tested yet |
| NFR-005 | Frame rates on PC and emulated phone before and after every stage | Not tested yet |
