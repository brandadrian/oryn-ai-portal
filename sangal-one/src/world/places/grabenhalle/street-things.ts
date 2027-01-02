import { ShapeUtils, TorusGeometry, Vector2, type Material } from 'three';
import type { GrabenhalleContent } from '../../../content/schemas/grabenhalle';
import type { Position } from '../../../shared/geometry';
import type { BodyCollector } from '../../building-kit/body-collector';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { colorNumber } from '../../building-kit/wall-frame';

const IRON = 0x34393b;
const CHAIN_LINKS = 7;
const RACK = 0x7d8588;
const PICTURE_M = 4;

/** Planted flat roofs of the annexes */
export function drawGreenRoofs(
  batch: CityBatch,
  green: Material,
  { height, outlines }: GrabenhalleContent['greenRoofs'],
): void {
  for (const outline of outlines)
    for (const triangle of ShapeUtils.triangulateShape(
      outline.map(([x, z]) => new Vector2(x, z)),
      [],
    )) {
      const points = triangle.map((index): [number, number] => outline[index] ?? [0, 0]);
      const [first, second, third] = points.map(([x, z]): Position => [x, height, z]);
      if (first && second && third)
        batch.triangle(
          green,
          [first, second, third],
          points.flat().map((value) => value / PICTURE_M),
        );
    }
}

/** Iron posts with chains along the pavement */
export function drawChainPosts(
  tools: PlaceTools,
  body: BodyCollector,
  posts: GrabenhalleContent['chainPosts'],
): void {
  let former: Position | null = null;
  for (const [x, z] of posts) {
    const y = tools.groundAt(x, z);
    body
      .moveTo([x, y, z])
      .add('column', IRON, [0, 0.5, 0], { size: [0.1, 1, 0.1] })
      .add('ball', IRON, [0, 1.02, 0], { size: [0.15, 0.15, 0.15] });
    tools.addObstacle({ x, z }, 0.15);
    const start = former;
    if (start) {
      const along = (share: number): Position => [
        start[0] + (x - start[0]) * share,
        start[1] + (y - start[1]) * share + 0.88 - 0.3 * (1 - (2 * share - 1) ** 2),
        start[2] + (z - start[2]) * share,
      ];
      for (let i = 0; i < CHAIN_LINKS; i++)
        body.moveTo([0, 0, 0]).limb(along(i / CHAIN_LINKS), along((i + 1) / CHAIN_LINKS), 0.018, IRON);
    }
    former = [x, y, z];
  }
}

/** Tubes of the frame: from and to, along and up */
const FRAME = [
  [-0.54, 0.36, -0.18, 0.8],
  [-0.54, 0.36, 0, 0.32],
  [0, 0.32, -0.18, 0.92],
  [-0.15, 0.77, 0.4, 0.8],
  [0, 0.32, 0.4, 0.8],
  [0.54, 0.36, 0.34, 1.01],
] as const;

let wheel: TorusGeometry | undefined;

function drawBicycle(
  tools: PlaceTools,
  body: BodyCollector,
  [x, z, turn]: [number, number, number],
  color: number,
): void {
  wheel ??= new TorusGeometry(0.33, 0.028, 5, 16);
  body.moveTo([x, tools.groundAt(x, z), z], turn);
  for (const along of [-0.54, 0.54]) body.add(wheel, 0x1b2225, [along, 0.36, 0]);
  for (const [fromX, fromY, toX, toY] of FRAME) {
    const length = Math.hypot(toX - fromX, toY - fromY);
    body.add('cube', color, [(fromX + toX) / 2, (fromY + toY) / 2, 0], {
      size: [length, 0.04, 0.04],
      roll: Math.atan2(toY - fromY, toX - fromX),
    });
  }
  body
    .add('cube', 0x3a2a22, [-0.2, 0.95, 0], { size: [0.28, 0.06, 0.15] })
    .add('cube', 0x22282a, [0.34, 1.02, 0], { size: [0.04, 0.04, 0.56] });
}

/** Bicycle stands and bicycles */
export function drawBicycles(tools: PlaceTools, body: BodyCollector, content: GrabenhalleContent): void {
  const { from, row, count, colors } = content.bicycles;
  for (let i = 0; i < count; i++) {
    const share = i / (count - 1);
    const [x, z] = [from[0] + row[0] * share, from[1] + row[1] * share];
    drawBicycle(
      tools,
      body,
      [x, z, 0.9 + (i % 3) * 0.1],
      colorNumber(colors[i % colors.length] ?? '#000000'),
    );
    const y = tools.groundAt(x, z);
    body
      .moveTo([x + 0.35, y, z + 0.25], 0.95)
      .limb([-0.3, 0, 0], [-0.3, 0.75, 0], 0.03, RACK)
      .limb([-0.3, 0.75, 0], [0.3, 0.75, 0], 0.03, RACK)
      .limb([0.3, 0.75, 0], [0.3, 0, 0], 0.03, RACK);
  }
  for (const [x, z, radius] of content.bicycleObstacles) tools.addObstacle({ x, z }, radius);
}

/** Collection point for waste and a parking meter */
export function drawCollectionPoint(
  tools: PlaceTools,
  body: BodyCollector,
  content: GrabenhalleContent,
): void {
  for (const { at, color } of content.collectionPoint) {
    const [x, z] = at;
    body
      .moveTo([x, tools.groundAt(x, z), z], 0.95)
      .add('cube', colorNumber(color), [0, 0.85, 0], { size: [1.5, 1.7, 1.25] })
      .add('cube', 0x2a2f30, [0, 1.76, 0], { size: [1.55, 0.12, 1.3] })
      .add('column', 0x171a1b, [0, 1.3, 0.64], { size: [0.3, 0.06, 0.3], pitch: Math.PI / 2 });
    tools.addObstacle({ x, z }, 1);
  }
  const [x, z] = content.parkingMeter;
  body
    .moveTo([x, tools.groundAt(x, z), z], 0.6)
    .add('cube', 0x4f5a60, [0, 0.8, 0], { size: [0.38, 1.6, 0.3] })
    .add('cube', 0x2456a4, [0, 1.85, 0], { size: [0.5, 0.5, 0.06] })
    .add('cube', 0xdfe5e6, [0, 1.2, 0.16], { size: [0.26, 0.3, 0.02] });
  tools.addObstacle({ x, z }, 0.3);
}
