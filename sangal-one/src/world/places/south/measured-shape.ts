import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { MeasuredTile } from '../measured-tile';

/** Chooses the material of a measured face from its corners and its normal, null leaves it out */
export type PickMaterial = (corners: Position[], normal: Position, isRoof: boolean) => Material | null;

const PICTURE_M = 2.4;
const FIFTIETHS = 50;
const SMALLEST = 1e-4;
const UPRIGHT = 0.02;
const FLAT = 0.2;
const STEEPEST = 0.3;

/** Only the roof, in one material */
export const onlyRoof =
  (material: Material): PickMaterial =>
  (_corners, _normal, isRoof) =>
    isRoof ? material : null;

function cornersOf(tile: MeasuredTile, index: number): Position[] {
  return [0, 3, 6].map((offset): Position => {
    const at = index * 9 + offset;
    return [
      tile.cx + (tile.shapes[at] ?? 0) / FIFTIETHS,
      (tile.shapes[at + 1] ?? 0) / FIFTIETHS,
      tile.cz + (tile.shapes[at + 2] ?? 0) / FIFTIETHS,
    ];
  });
}

function normalOf([a, b, c]: Position[]): [Position, number] {
  const [ax = 0, ay = 0, az = 0] = a ?? [];
  const e = [(b?.[0] ?? 0) - ax, (b?.[1] ?? 0) - ay, (b?.[2] ?? 0) - az];
  const f = [(c?.[0] ?? 0) - ax, (c?.[1] ?? 0) - ay, (c?.[2] ?? 0) - az];
  const [e0 = 0, e1 = 0, e2 = 0] = e;
  const [f0 = 0, f1 = 0, f2 = 0] = f;
  const normal: Position = [e1 * f2 - e2 * f1, e2 * f0 - e0 * f2, e0 * f1 - e1 * f0];
  return [normal, Math.hypot(...normal)];
}

/** Pictures follow the direction of the face: along the wall, and up the slope of a roof */
function picturesOf(corners: Position[], [nx, , nz]: Position, isRoof: boolean, metres: number): number[] {
  const flat = Math.hypot(nx, nz);
  const ux = flat > UPRIGHT ? -nz / flat : 1;
  const uz = flat > UPRIGHT ? nx / flat : 0;
  return corners.flatMap(([x, y, z]) => [
    (x * ux + z * uz) / metres,
    isRoof ? (flat < FLAT ? (x * uz - z * ux) / metres : y / Math.max(flat, STEEPEST) / metres) : y / metres,
  ]);
}

interface MeasuredShape {
  id: string;
  pick: PickMaterial;
  metres?: number;
  /** Changes the corners before they are drawn */
  fix?: (corners: Position[]) => void;
}

/** Draws the measured roof and wall faces of a house with own materials */
export function drawMeasuredShape(batch: CityBatch, tile: MeasuredTile, { id, pick, metres = PICTURE_M, fix }: MeasuredShape): void {
  let roofAt = 0;
  let wallAt = 0;
  for (const house of tile.houses) wallAt += house.r;
  for (const house of tile.houses) {
    if (String(house.id) === id)
      for (const [from, count, isRoof] of [
        [roofAt, house.r, true],
        [wallAt, house.w, false],
      ] as const)
        for (let i = from; i < from + count; i++) drawFace(batch, tile, [i, isRoof], { id, pick, metres, fix });
    roofAt += house.r;
    wallAt += house.w;
  }
}

function drawFace(batch: CityBatch, tile: MeasuredTile, [index, isRoof]: readonly [number, boolean], shape: MeasuredShape): void {
  const corners = cornersOf(tile, index);
  const [normal, length] = normalOf(corners);
  if (length < SMALLEST) return;
  const unit: Position = [normal[0] / length, normal[1] / length, normal[2] / length];
  const material = shape.pick(corners, unit, isRoof);
  if (!material) return;
  shape.fix?.(corners);
  const [a, b, c] = corners;
  if (a && b && c) batch.triangle(material, [a, b, c], picturesOf(corners, unit, isRoof, shape.metres ?? PICTURE_M));
}
