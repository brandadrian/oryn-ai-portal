import type { Object3D } from 'three';
import type { PostersContent } from '../../../content/schemas/posters';
import type { Point, Position } from '../../../shared/geometry';
import type { GroundHeight } from '../../building-kit/batch-meshes';
import type { BodyCollector } from '../../building-kit/body-collector';
import type { BuildingKit } from '../../building-kit/building-kit';
import type { CityBatch } from '../../building-kit/city-batch';
import { drawPosterFace } from '../../building-kit/poster-pictures';

export type PosterColumn = PostersContent['columns'][number];
export type PosterPanel = PostersContent['panels'][number];

/** Where the stands of one part of the city are drawn */
export interface PosterSite {
  kit: BuildingKit;
  batch: CityBatch;
  body: BodyCollector;
  groundAt: GroundHeight;
  /** Round obstacle for the player and the traffic */
  addObstacle: (place: Point, radius: number) => void;
}

const DARK_GREEN = 0x23453c;
const LIGHT = 0xcfcabb;
const GOLD = 0xd8b04a;
const COLUMN = { radius: 0.62, top: 2.75, posterFrom: 0.72, posterWidth: 1.18, posterHeight: 1.69 } as const;
const COLUMN_SIDES = 24;
/** Outline of the column from the foot to the knob: radius and height */
const PROFILES = [
  [DARK_GREEN, [[0.7, 0], [0.7, 0.5], [0.6, 0.5]]],
  [LIGHT, [[0.605, 0.5], [0.605, COLUMN.top]]],
  [DARK_GREEN, [[0.6, COLUMN.top], [0.77, COLUMN.top], [0.77, 2.89], [0.52, 2.89], [0.52, 3.09], [0, 3.09]]],
  [GOLD, [[0.15, 3.09], [0.15, 3.23], [0, 3.23]]],
] as const; // prettier-ignore
/** Flat pieces that follow the curve of the column, per poster */
const PIECES = 8;
const PANEL = { posterWidth: 0.98, middle: 1.32, thickness: 0.2 } as const;

/** Round column with three posters */
function drawColumn(
  { kit: { posters }, batch, body, groundAt, addObstacle }: PosterSite,
  { at: [x, z], posters: shown }: PosterColumn,
): void {
  const ground = groundAt(x, z);
  body.moveTo([x, ground, z]);
  for (const [color, outline] of PROFILES) body.lathe(outline, COLUMN_SIDES, color);
  const spread = COLUMN.posterWidth / COLUMN.radius;
  for (const [i, id] of shown.entries()) {
    const first = (i * 2 * Math.PI) / shown.length - spread / 2;
    const [left, bottom, right, top] = posters.areaOf(id);
    const at = (share: number, up: number): Position => {
      const angle = first + share * spread;
      return [
        x + Math.sin(angle) * COLUMN.radius,
        ground + COLUMN.posterFrom + up * COLUMN.posterHeight,
        z + Math.cos(angle) * COLUMN.radius,
      ];
    };
    for (let piece = 0; piece < PIECES; piece++) {
      const [from, to] = [piece / PIECES, (piece + 1) / PIECES];
      batch.picture(
        posters.material,
        [at(from, 0), at(to, 0), at(to, 1), at(from, 1)],
        [left + (right - left) * from, bottom, left + (right - left) * to, top],
      );
    }
  }
  addObstacle({ x, z }, COLUMN.radius + 0.1);
}

/** Upright panel at a stop with a poster on both sides */
function drawPanel(
  { kit: { posters }, batch, body, groundAt, addObstacle }: PosterSite,
  { at: [x, z, turn], posters: shown }: PosterPanel,
): void {
  const ground = groundAt(x, z);
  body
    .moveTo([x, ground, z], turn)
    .add('cube', 0x3a4044, [0, 1.25, 0], { size: [1.25, 2.1, 0.16] })
    .add('cube', 0xdfe3da, [0, 1.3, 0], { size: [1.05, 1.8, PANEL.thickness] });
  for (const side of [-0.45, 0.45]) body.add('cube', 0x3a4044, [side, 0.1, 0], { size: [0.12, 0.3, 0.12] });
  for (const [i, id] of shown.entries())
    drawPosterFace(batch, posters, id, {
      at: [x, ground + PANEL.middle, z],
      turn: turn + i * Math.PI,
      width: PANEL.posterWidth,
      out: PANEL.thickness / 2,
    });
  addObstacle({ x, z }, 0.35);
}

/** Poster columns and panels of one part of the city. All bodies become one mesh. */
export function drawPosterStands(
  site: PosterSite,
  parent: Object3D,
  { columns, panels }: Pick<PostersContent, 'columns' | 'panels'>,
): void {
  if (!columns.length && !panels.length) return;
  for (const column of columns) drawColumn(site, column);
  for (const panel of panels) drawPanel(site, panel);
  const mesh = site.body.addTo(parent, site.kit.materials.painted);
  mesh.castShadow = mesh.receiveShadow = true;
}
