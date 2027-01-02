import type { MeshStandardMaterial } from 'three';
import type { Position } from '../../../../shared/geometry';
import { createRandomFor, type Random } from '../../../../shared/random';
import { addGrain, paintTexture } from '../../../rendering/canvas-texture';
import { createSurface } from '../../../rendering/materials';
import type { CityBatch } from '../../../building-kit/city-batch';
import type { OldTownPavingContent, PavedLane } from '../../../../content/schemas/old-town-paving';
import type { EastSite } from '../east-tools';
import { layOnGround } from './ground-surface';

const ROWS_GROUND = '#77746e';
const ROWS_COLOR = 0xdcdcda;
const ASPHALT_COLOR = 0xcfd0d2;
const ROW_OFFSET = -4;
const ASPHALT_OFFSET = -5;
/** Lanes lie a little above each other in the order they are drawn */
const LAYER_M = 0.0003;
const ROWS_HEIGHT_M = 0.012;
const ASPHALT_HEIGHT_M = 0.05;
const PIECE_M = 4;

/** Light rows of granite setts, a few longer stones in between */
function paintRows(random: Random): MeshStandardMaterial {
  const picture = paintTexture(512, 512, (context, fill) => {
    fill(0, 0, 512, 512, ROWS_GROUND);
    for (let y = 0; y < 32; y++)
      for (let x = -createRandomFor(y + 900)() * 34; x < 512;) {
        const width = 20 + random() * 22;
        const light = 142 + random() * 46 + (random() < 0.06 ? 24 : 0);
        fill(x + 1, y * 16 + 1, width - 2, 14, `rgb(${light | 0},${(light - 1) | 0},${(light - 5) | 0})`);
        fill(x + 2, y * 16 + 2, width - 4, 2, '#ffffff20');
        x += width;
      }
    addGrain(context, 20, random);
  });
  return layOnGround(createSurface(picture, ROWS_COLOR), ROW_OFFSET);
}

/** Asphalt with a row of light stones on both edges */
function paintAsphalt(random: Random): MeshStandardMaterial {
  const picture = paintTexture(256, 256, (context, fill) => {
    fill(0, 0, 256, 256, '#7d7e7f');
    addGrain(context, 34, random);
    for (const edge of [0, 240])
      for (let y = 0; y < 8; y++) {
        const light = (172 + random() * 24) | 0;
        fill(edge + 1, y * 32 + 1, 14, 30, `rgb(${light},${light - 2},${light - 6})`);
      }
  });
  return layOnGround(createSurface(picture, ASPHALT_COLOR), ASPHALT_OFFSET);
}

type Edge = readonly [leftX: number, leftZ: number, rightX: number, rightZ: number];

/** Left and right edge of the lane at every point */
function edgesOf(points: PavedLane['points'], halfWidth: number): Edge[] {
  return points.map(([x, z], i) => {
    const [beforeX, beforeZ] = points[Math.max(0, i - 1)] ?? [x, z];
    const [afterX, afterZ] = points[Math.min(points.length - 1, i + 1)] ?? [x, z];
    const length = Math.hypot(afterX - beforeX, afterZ - beforeZ);
    const sideX = ((afterZ - beforeZ) / length) * halfWidth;
    const sideZ = ((afterX - beforeX) / length) * halfWidth;
    return [x - sideX, z + sideZ, x + sideX, z - sideZ];
  });
}

interface Lane {
  material: MeshStandardMaterial;
  isAsphalt: boolean;
  height: number;
  /** Metres along the lane for one picture */
  pictureLength: number;
  halfWidth: number;
}

/** One piece of a lane between two cross lines, in one or two strips across */
function drawPiece(
  batch: CityBatch,
  lane: Lane,
  [from, to]: readonly [Edge, Edge],
  [start, end]: readonly [number, number],
): void {
  const across = lane.isAsphalt ? 1 : (lane.halfWidth * 2) / lane.pictureLength;
  const strips = lane.halfWidth > 3 ? 2 : 1;
  const at = (edge: Edge, share: number): Position => [
    edge[0] + (edge[2] - edge[0]) * share,
    lane.height,
    edge[1] + (edge[3] - edge[1]) * share,
  ];
  for (let strip = 0; strip < strips; strip++) {
    const [left, right] = [strip / strips, (strip + 1) / strips];
    batch.triangle(
      lane.material,
      [at(from, left), at(to, left), at(to, right)],
      [left * across, start, left * across, end, right * across, end],
    );
    batch.triangle(
      lane.material,
      [at(from, left), at(to, right), at(from, right)],
      [left * across, start, right * across, end, right * across, start],
    );
  }
}

function drawLane(batch: CityBatch, lane: Lane, points: PavedLane['points']): void {
  const edges = edgesOf(points, lane.halfWidth);
  let done = 0;
  for (let i = 1; i < points.length; i++) {
    const [[x0, z0], [x1, z1]] = [points[i - 1] ?? [0, 0], points[i] ?? [0, 0]];
    const [first, second] = [edges[i - 1] ?? [0, 0, 0, 0], edges[i] ?? [0, 0, 0, 0]];
    const length = Math.hypot(x1 - x0, z1 - z0);
    const pieces = Math.ceil(length / PIECE_M);
    for (let j = 0; j < pieces; j++) {
      const mix = (share: number): Edge =>
        first.map((value, index) => value + ((second[index] ?? 0) - value) * share) as unknown as Edge;
      drawPiece(
        batch,
        lane,
        [mix(j / pieces), mix((j + 1) / pieces)],
        [
          (done + (length * j) / pieces) / lane.pictureLength,
          (done + (length * (j + 1)) / pieces) / lane.pictureLength,
        ],
      );
    }
    done += length;
  }
}

/** Light granite rows in the lanes and a band of asphalt in the Multergasse. */
export function drawPaving({ tools, batch }: EastSite, paving: OldTownPavingContent): void {
  tools.surfaces.paving.color.setRGB(2.5, 2.72, 3.02);
  tools.surfaces.abbeyPaving.color.setRGB(1.3, 1.31, 1.32);
  const rows = paintRows(tools.random);
  const asphalt = paintAsphalt(tools.random);
  rows.roughness = 0.85;
  let layer = 0;
  const draw = ({ halfWidth, points }: PavedLane, isAsphalt: boolean, pictureLength = PIECE_M): void => {
    layer++;
    const height = (isAsphalt ? ASPHALT_HEIGHT_M : ROWS_HEIGHT_M) + layer * LAYER_M;
    const material = isAsphalt ? asphalt : rows;
    drawLane(batch, { material, isAsphalt, height, pictureLength, halfWidth }, points);
  };
  for (const lane of paving.lanes) draw(lane, false);
  draw(paving.asphalt.lane, true, paving.asphalt.pictureLength);
}
