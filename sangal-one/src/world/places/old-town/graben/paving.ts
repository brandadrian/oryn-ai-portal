import { ShapeUtils, Vector2, type Material } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { RoadPoint } from '../east-tools';
import { groundColor, paintAsphalt } from './paint';
import type { GrabenWork } from './work';

const ROAD_KINDS = ['secondary', 'residential', 'service', 'living_street'];

export interface Road {
  points: RoadPoint[];
  name: string;
}

/** Asphalt over pavements and squares inside the outline */
function drawSkin(work: GrabenWork, asphalt: Material): void {
  const outline = work.content.asphaltOutline;
  for (const triangle of ShapeUtils.triangulateShape(
    outline.map(([x, z]) => new Vector2(x, z)),
    [],
  )) {
    const corners = triangle.map((index): readonly [number, number] => outline[index] ?? [0, 0]);
    const [first = [0, 0], second = [0, 0], third = [0, 0]] = corners;
    const lift = ([x, z]: readonly [number, number]): Position => [x, -0.016, z];
    work.site.batch.triangle(
      asphalt,
      [lift(first), lift(second), lift(third)],
      corners.flat().map((value) => value / 7),
    );
  }
}

/** Disc at the end of a piece of road, so that corners are round */
function drawDisc(
  work: GrabenWork,
  material: Material,
  [x, z]: readonly [number, number],
  [radius, y]: readonly [number, number],
): void {
  for (let i = 0; i < 14; i++) {
    const first = (i * Math.PI) / 7;
    const second = ((i + 1) * Math.PI) / 7;
    work.site.batch.triangle(
      material,
      [
        [x, y, z],
        [x + radius * Math.sin(first), y, z + radius * Math.cos(first)],
        [x + radius * Math.sin(second), y, z + radius * Math.cos(second)],
      ],
      [
        0.5,
        0.5,
        0.5 + 0.3 * Math.sin(first),
        0.5 + 0.3 * Math.cos(first),
        0.5 + 0.3 * Math.sin(second),
        0.5 + 0.3 * Math.cos(second),
      ],
    );
  }
}

const widthOf = (kind: string): number => (kind === 'service' ? 2.1 : kind === 'residential' ? 3 : 4);

function drawRoad(work: GrabenWork, points: readonly RoadPoint[], width: number, kerb: Material): void {
  const { batch, tools } = work.site;
  points.forEach(([x, z], j) => {
    if (z < -172 || x < -344) return;
    drawDisc(work, kerb, [x, z], [width + 0.3, -0.011]);
    drawDisc(work, tools.surfaces.street, [x, z], [width, 0]);
    const before = points[j - 1];
    if (!j || !before) return;
    const [beforeX, beforeZ] = before;
    const length = Math.hypot(x - beforeX, z - beforeZ);
    const dx = ((z - beforeZ) / length) * (width + 0.3);
    const dz = (-(x - beforeX) / length) * (width + 0.3);
    batch.quad(
      kerb,
      [
        [beforeX + dx, -0.011, beforeZ + dz],
        [x + dx, -0.011, z + dz],
        [x - dx, -0.011, z - dz],
        [beforeX - dx, -0.011, beforeZ - dz],
      ],
      1,
      1,
    );
  });
}

/** Asphalt, roads with granite kerbs and round corners. Gives back the roads that were drawn. */
export function drawStreets(work: GrabenWork): Road[] {
  const { tools } = work.site;
  const asphalt = paintAsphalt(tools.random);
  const kerb = groundColor(0xb9b5ac, -2.7);
  drawSkin(work, asphalt);
  const drawn: Road[] = [];
  for (const [, points, isBridge, kind, name] of tools.survey.roads) {
    const isInArea =
      points.some(([x, z]) => x > -345 && x < -160 && z > -172 && z < 30) && points.every(([x]) => x < -130);
    if (isBridge || !kind || !ROAD_KINDS.includes(kind) || !isInArea) continue;
    const cut = tools.clipToOldTown(points);
    drawn.push({ points: cut, name });
    drawRoad(work, cut, widthOf(kind), kerb);
  }
  return drawn;
}
