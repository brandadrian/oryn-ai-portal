import type { Material, MeshStandardMaterial } from 'three';
import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import type { Random } from '../../../shared/random';
import type { BuildingKit } from '../../building-kit/building-kit';
import { addGrain, paintTexture } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';
import type { Levels, WallLines } from './levels';
import { drawTube, type StreetSite } from './street-site';

const PICTURE_PX = 256;
const RAILING = 0x1c2022;
const COPING = { radius: 0.13, color: 0xb4b2aa };
const OBSTACLE = { first: 0.25, step: 0.55, radius: 0.3 };
const STEPS = 12;

/** Rough stone of the walls and plain concrete of the parapets */
export interface WallMaterials {
  rubble: MeshStandardMaterial;
  concrete: MeshStandardMaterial;
}

/** The order of the pictures keeps the order of the shared random numbers. */
export function createWallMaterials(kit: BuildingKit, random: Random): WallMaterials {
  const rubble = createPlacedSurface(kit.plasters.get(26, true), 0x8f8c84);
  const concrete = createPlacedSurface(
    paintTexture(PICTURE_PX, PICTURE_PX, (context, fill) => {
      fill(0, 0, PICTURE_PX, PICTURE_PX, '#b3b2ab');
      addGrain(context, 26, random);
      for (let y = 0; y < PICTURE_PX; y += 26) fill(0, y, PICTURE_PX, 2, '#8d8c8566');
      for (let i = 0; i < 9; i++) fill(random() * PICTURE_PX, 0, 3 + random() * 9, PICTURE_PX, '#6f6e6818');
    }),
    0xd2d1ca,
  );
  return { rubble, concrete };
}

export interface RetainingWall {
  material: Material;
  /** Height of the foot at a place */
  footAt: (x: number, z: number) => number;
  /** How far the coping stands above the street */
  above?: number;
}

/** Wall between the height of the street at the top and its foot below */
export function drawRetainingWall(
  site: StreetSite,
  levels: Levels,
  { top, foot }: WallLines,
  wall: RetainingWall,
): void {
  const { material, footAt, above = 0.14 } = wall;
  for (let i = 1; i < top.length; i++) {
    const [x, z] = foot[i - 1] ?? [0, 0];
    const [toX, toZ] = foot[i] ?? [0, 0];
    const [y, toY] = [levels.terrainAt(...(top[i - 1] ?? [0, 0])), levels.terrainAt(...(top[i] ?? [0, 0]))];
    const length = Math.hypot(toX - x, toZ - z);
    site.batch.quad(
      material,
      [
        [x, footAt(x, z), z],
        [toX, footAt(toX, toZ), toZ],
        [toX, toY + above, toZ],
        [x, y + above, z],
      ],
      length / 3,
      1.4,
    );
    drawTube(
      site,
      [
        [x, y + above, z],
        [toX, toY + above, toZ],
      ],
      COPING.radius,
      COPING.color,
    );
    for (let along = OBSTACLE.first; along < length; along += OBSTACLE.step)
      site.tools.addObstacle(
        { x: x + ((toX - x) * along) / length, z: z + ((toZ - z) * along) / length },
        OBSTACLE.radius,
      );
  }
}

/** Black railing on the wall, with three bars and posts about every 1.5 metres */
function drawRailing(site: StreetSite, { top, foot }: WallLines): void {
  for (let i = 1; i < foot.length; i++) {
    const [x, z] = foot[i - 1] ?? [0, 0];
    const [toX, toZ] = foot[i] ?? [0, 0];
    const y = site.groundAt(...(top[i - 1] ?? [0, 0])) + 0.1;
    const toY = site.groundAt(...(top[i] ?? [0, 0])) + 0.1;
    const posts = Math.round(Math.hypot(toX - x, toZ - z) / 1.5);
    for (const height of [0.35, 0.68, 1.02])
      drawTube(
        site,
        [
          [x, y + height, z],
          [toX, toY + height, toZ],
        ],
        height > 1 ? 0.035 : 0.02,
        RAILING,
      );
    for (let j = 0; j <= posts; j++) {
      const share = j / posts;
      const [postX, postZ, postY] = [x + (toX - x) * share, z + (toZ - z) * share, y + (toY - y) * share];
      drawTube(
        site,
        [
          [postX, postY - 0.1, postZ],
          [postX, postY + 1.02, postZ],
        ],
        0.028,
        RAILING,
      );
    }
  }
}

function drawStairs(
  site: StreetSite,
  levels: Levels,
  { from, to, topAt, footAt }: BlumenbergplatzContent['mainRoadWall']['stairs'],
): void {
  const [top, bottom] = [site.groundAt(...topAt), levels.terrainAt(...footAt)];
  for (let i = 0; i < STEPS; i++) {
    const share = (i + 0.5) / STEPS;
    const [x, z] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
    const y = top + 0.1 - ((top - bottom) * (i + 1)) / (STEPS + 1);
    site.body.moveTo([x, y, z], -0.16).add('cube', 0xaeaca3, [0, -0.6, 0], { size: [0.4, 1.2, 2] });
  }
  for (const side of [-1, 1])
    drawTube(
      site,
      [
        [from[0], top + 1, from[1] + side],
        [to[0], bottom + 1, to[1] + side],
      ],
      0.03,
      RAILING,
    );
}

/** Between the main road and the Unterer Graben: wall with a black railing, stairs at the corner of the house */
export function drawMainRoadWall(
  site: StreetSite,
  levels: Levels,
  rubble: Material,
  stairs: BlumenbergplatzContent['mainRoadWall']['stairs'],
): void {
  const wall = { top: levels.mainRoad.top.slice(1), foot: levels.mainRoad.foot.slice(1) };
  drawRetainingWall(site, levels, wall, { material: rubble, footAt: () => 0.6 });
  drawRailing(site, wall);
  drawStairs(site, levels, stairs);
}
