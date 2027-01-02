# plan-019 Banks, Tibits and Neumarkt closer to reality

Requirement: [FR-119](../software-requirements-specification.md#proposed-fr-119), confirmed by Adrian on 2 January 2027. He compared the Tibits of two models in pictures and chose the version of Opus, which builds the other houses in the same quality. Every building is a pull request of its own.

| # | Stage | Point | Status |
|---:|---|---:|---|
| 1 | Sample: the Tibits house at Bahnhofplatz 1a | 1 | Built and chosen |
| 2 | Kantonalbank headquarters and the name at the branch in Multergasse | 2 | Built, waits for pictures |
| 3 | Raiffeisen houses at the Red Square | 3 | Built, waits for pictures |
| 4 | Neumarkt 1 to 5 | 4 | Built, waits for pictures |

Photos are only looked at, see the [list](../assets/sources/photo-references.md).

## Stage 1: Tibits

Hand-built fronts on the surveyed outline, `src/world/places/tibits/` with the content `src/content/2027/tibits.json`. Left out: the company's logo, terrace and trees. No photo shows the west front, it follows the other two.

## Stage 2: Kantonalbank

Hand-built fronts on the surveyed corners, `src/world/places/kantonalbank/` with the content `src/content/2027/kantonalbank.json`: concrete ribs, five rows of windows with bronze panels, the wide band, the set-back ground floor of glass on columns, two entrances with the name, railings on the roof. Roof, top storey and staircases come from the survey. The branch in Multergasse has its name above the shop window.

Left out: the bank's logo, the sculpture on the square, and the names of tenants. The staircases between the wings are not visible in any photo and stay plain.

## Stage 3: Raiffeisen

Hand-built fronts in `src/world/places/lounge/`, in place of the measured walls: the grey metal house with the two-storey entrance under the building, the concrete grid with brass frames and coloured fields, and Raiffeisenplatz 8 with flat clinker bricks, five floors of windows that change their rhythm, glass set back at the square, perforated bricks and box windows at the stairs. The high building has deeper ribs and a dark ground floor. The name stands at every entrance as plain text.

Left out: the bank's logo. The house of the seventies does not belong to Raiffeisen and stays as it is.

## Stage 4: Neumarkt

New fronts in `src/world/places/neumarkt/`, with their looks in `src/content/2027/neumarkt.json`. Glass panels with joints, windows behind them, posts and light fins on the towers, shop windows with the goods behind the glass, canopies, a portal at each of the five entrances, louvres, skylights, ventilation and plants on the roofs. Shops, signs and boards stay where they were.

Neumarkt 1 and 2 are pale on the photos, 3 to 5 are blue. Before, all were blue. The lettering on Neumarkt 1 is now dark, as in reality. The survey had joined two walls of Neumarkt 4, so that 32 metres of its north front were missing. The content corrects this.

Left out: the steps up to the entrance of Neumarkt 1 and 2, because the ground is not part of FR-119.

## Test results

| Stage | Check | Result |
|---:|---|---|
| 1 | `npm run check`: types, lint, format, layers, unit tests, build | Passed on 2 January 2027. 13,881 triangles, 8,524 more only close by |
| 1 | Pictures of both versions from the same three places | Done on the Linux PC, Adrian chose this version |
| 1 | `tools/test.sh speed` and `memory` before and after | Not run yet, needs the Linux PC |
| 2 | `npm run check` with `tests/unit/kantonalbank.test.ts` | Passed on 2 January 2027. About 10,600 triangles, 2,450 more only close by |
| 2 | Pictures next to photos, speed and memory | Not run yet, needs the Linux PC |
| 3 | `npm run check` with `tests/unit/raiffeisen.test.ts` | Passed on 2 January 2027. About 33,600 triangles instead of 46,500 before, 29,700 more only close by |
| 3 | Pictures next to photos, speed and memory | Not run yet, needs the Linux PC |
| 4 | `npm run check` with `tests/unit/neumarkt.test.ts` | Passed on 2 January 2027. About 32,500 triangles for all five buildings, 19,300 more only close by |
| 4 | Pictures next to photos, speed and memory | Not run yet, needs the Linux PC |
