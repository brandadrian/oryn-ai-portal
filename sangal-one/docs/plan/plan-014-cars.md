# plan-014: Cars, vans and small lorries as in reality

Requirement: FR-122, confirmed by Adrian on 2 January 2027, with point 9 for vans and small lorries added the same day. Adrian liked the sample car, so the other shapes follow.

| Spec | Package | Status |
|---|---|---|
| FR-122 points 1 to 5, 7, 8 | Shapes from `tools/models/car.py`: small car, hatchback, saloon, estate, SUV | Built |
| FR-122 point 9 | Panel van, box van, small lorry | Built |
| FR-122 points 1, 6 | Driving: every car and van in the traffic takes a shape in turn, `app/parts/traffic/car-models.ts` | Built |
| FR-122 points 1, 6 | Parked: one simple form per shape, drawn as instances near the player, `app/parts/traffic/parked-models.ts` | Built |

Parked cars show no number plates, because all cars of one shape are drawn at once. They take their places from `drawFurniture`, so they stand in the parking bays of PR 98 without a change.

## Tests

| Test | How | Result |
|---|---|---|
| Types, lint, layers, unit tests, build | `npm run check` | Passed on 2 January 2027 |
| Look of every shape | Picture of all shapes side by side, outside the game | Done |
| Look in the game | Browser tests and pictures on the Mac | First run: groups traffic, bus, years and play green, but no lorry in the traffic and parked bodies too high above the wheels. Both fixed with unit tests, to be repeated |
| Frame rate and memory | `tools/test.sh speed` and `memory` before and after | Not tested yet |
