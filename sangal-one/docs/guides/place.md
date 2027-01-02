# Add a hand-built place

One folder or file that draws a place which the measured houses do not show well enough. Claude writes the drawing, the content file can be filled in by the local model.

## Files

| File | Content |
|---|---|
| `src/content/2027/NAME.json` | Positions, sizes, colours, texts. Listed in `src/years/2027/index.ts` and `src/years/city-year.ts` |
| `src/content/schemas/NAME.ts` | Shape of the content, listed in `schemas/index.ts`. A mistake is reported with its path and a plain sentence, for example `houses.123.axis: must be a length in metres above 0` |
| `src/world/places/NAME/` | `drawX(tools, batch, content)`, one file per kind of thing |
| `src/app/parts/city/places/NAME.ts` | Connects the place with its tile, listed in `parts.ts` and `setup-all.ts` |
| `tests/unit/`, `tests/browser/views.json` | A test of the rules and one fixed view |

The tools for walls, windows, signs and roofs are in `src/world/building-kit/` and `src/world/rendering/`, `tools` is described in `building-kit/place-tools.ts`.

## Rules

- **Heights:** boxes (`batch.box`) are lifted onto the ground automatically. Parts and faces need the real height, so `tools.groundAt(x, z)` is the `base` of a wall.
- **Random numbers** come from `tools.random` or `createRandomFor(id)`. A new call to `tools.random` in the old town changes everything that is drawn after it.
- **Obstacles:** `tools.addObstacle({ x, z }, radius)`.
- **Look:** the first example goes into the preview before the rest is built ([sample first](../plan/README.md#sample-first)).

## Complete small example

It is a real, passing test that can be copied: `tests/unit/example-place.test.ts`.

```ts
// src/content/schemas/kiosk.ts, then register it in schemas/index.ts
const metres = z.number().positive('must be a length in metres above 0');
export const kiosk = z.strictObject({
  source: text, at: z.strictObject({ x: z.number(), z: z.number() }),
  width: metres, height: metres, color, awning: color,
});
export type KioskContent = z.infer<typeof kiosk>;

// src/content/2027/kiosk.json, then register it in years/2027/index.ts and years/city-year.ts
{ "source": "Invented", "at": { "x": 10, "z": 20 }, "width": 4, "height": 2.6, "color": "#3c5a48", "awning": "#b04030" }

// src/world/places/kiosk.ts
const DEPTH_M = 2;
export function drawKiosk(tools: PlaceTools, batch: CityBatch, { at, width, height, ...look }: KioskContent): void {
  // Boxes are lifted onto the ground later, parts and faces need the real height
  const ground = tools.groundAt(at.x, at.z);
  batch.box([at.x, height / 2, at.z], [width, height, DEPTH_M], colorNumber(look.color));
  const front = new WallFrame(batch, {
    from: { x: at.x - width / 2, z: at.z + DEPTH_M / 2 },
    to: { x: at.x + width / 2, z: at.z + DEPTH_M / 2 },
    base: ground, eave: ground + height,
  });
  front.part('pane', [0, 1.5, 0.02], [width - 0.6, 1.1, 1]);
  front.block([0, 0.9, 0.3], [width, 0.06, 0.3], '#d8d0c0');
  front.slope(tools.kit.awning(colorNumber(look.awning)), [-width / 2, width / 2], [2.1, 1], [2.5, 0]);
  tools.addObstacle(at, width / 2);
}

// src/app/parts/city/places/kiosk.ts
export function setup(): void {
  parts.districtBuild.landmark('1,3', (tile, group, batch) => {
    drawKiosk(parts.placeTools.placeTools(), batch, content.kiosk);
  });
}
```

## Check

`tools/node.sh npm run check`, then `tools/test.sh pictures NAME --accept` once for the new view.
