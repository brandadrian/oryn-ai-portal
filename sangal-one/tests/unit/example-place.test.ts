// A complete small place: content with schema, a createX function that draws it, and its test. Copy it for new places
import { BoxGeometry, MeshBasicMaterial } from 'three';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { color, text } from '../../src/content/schemas/basics';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import type { PlaceTools } from '../../src/world/building-kit/place-tools';
import { WallFrame, colorNumber } from '../../src/world/building-kit/wall-frame';

// src/content/schemas/kiosk.ts
const metres = z.number().positive('must be a length in metres above 0');
const kiosk = z.strictObject({
  source: text,
  at: z.strictObject({ x: z.number(), z: z.number() }),
  width: metres,
  height: metres,
  color,
  awning: color,
});
type KioskContent = z.infer<typeof kiosk>;

// src/content/2027/kiosk.json
const content = {
  source: 'Invented',
  at: { x: 10, z: 20 },
  width: 4,
  height: 2.6,
  color: '#3c5a48',
  awning: '#b04030',
};

// src/world/places/kiosk.ts
const DEPTH_M = 2;
type KioskTools = Pick<PlaceTools, 'groundAt' | 'addObstacle'> & { kit: Pick<PlaceTools['kit'], 'awning'> };

function drawKiosk(tools: KioskTools, batch: CityBatch, { at, width, height, ...look }: KioskContent): void {
  // Boxes are lifted onto the ground later, parts and faces need the real height
  const ground = tools.groundAt(at.x, at.z);
  batch.box([at.x, height / 2, at.z], [width, height, DEPTH_M], colorNumber(look.color));
  const front = new WallFrame(batch, {
    from: { x: at.x - width / 2, z: at.z + DEPTH_M / 2 },
    to: { x: at.x + width / 2, z: at.z + DEPTH_M / 2 },
    base: ground,
    eave: ground + height,
  });
  front.part('pane', [0, 1.5, 0.02], [width - 0.6, 1.1, 1]);
  front.block([0, 0.9, 0.3], [width, 0.06, 0.3], '#d8d0c0');
  front.slope(tools.kit.awning(colorNumber(look.awning)), [-width / 2, width / 2], [2.1, 1], [2.5, 0]);
  tools.addObstacle(at, width / 2);
}

it('draws the kiosk in front of its wall', () => {
  const batch = new CityBatch(new BoxGeometry());
  const obstacles: unknown[] = [];
  const material = new MeshBasicMaterial() as unknown as ReturnType<KioskTools['kit']['awning']>;
  const tools: KioskTools = {
    groundAt: () => 5,
    addObstacle: (...obstacle) => obstacles.push(obstacle),
    kit: { awning: () => material },
  };
  drawKiosk(tools, batch, kiosk.parse(content));
  expect([...batch.parts.values()].map(({ kind }) => kind)).toEqual(['pane', 'part']);
  const [positions = []] = batch.faces.get(material) ?? [];
  expect(positions.slice(0, 6)).toEqual([8, 7.1, 22, 12, 7.1, 22]);
  expect(obstacles).toEqual([[{ x: 10, z: 20 }, 2]]);
});

it('explains what is wrong with a length', () => {
  const { error } = kiosk.safeParse({ ...content, width: -4 });
  expect(error?.issues[0]?.message).toBe('must be a length in metres above 0');
});
