import type { Position } from '../../../shared/geometry';
import type { Ground } from './site';
import type { Field, StandShape } from './stand-shape';
import type { StandMaterials } from './stand-materials';

const FIELDS = 40;
const GLASS_FROM_M = -10;
const EAVE_M = -13.4;

/** Roof strip with dark underside and the light arched fascia */
function drawRoofStrip(
  { batch }: Ground,
  shape: StandShape,
  materials: StandMaterials,
  near: Field,
  far: Field,
): void {
  const front = ([along, height]: Field, lift: number): Position =>
    shape.at(along, -0.9, height + lift + 0.05);
  const rear = ([, , along, back, height]: Field, lift: number): Position =>
    shape.at(along, back + 0.3, height + lift);
  batch.quad(materials.sheetRoof, [front(near, 0), front(far, 0), rear(far, 0), rear(near, 0)], 2.4, 9);
  batch.quad(
    materials.underside,
    [front(near, -0.28), front(far, -0.28), rear(far, -0.28), rear(near, -0.28)],
    2.4,
    9,
  );
  batch.quad(
    materials.fascia,
    [front(near, -0.95), front(far, -0.95), front(far, 0.08), front(near, 0.08)],
    1,
    1,
  );
}

/** Back wall: masonry, near band of glass and sheet under the roof */
function drawBackWall(
  { batch }: Ground,
  shape: StandShape,
  materials: StandMaterials,
  near: Field,
  far: Field,
): void {
  const wall = ([, , along, back]: Field, height: number): Position => shape.at(along, back, height);
  const foot = shape.floor - 2.4;
  const top = (field: Field): number => field[4] - 0.25;
  batch.quad(
    materials.wall,
    [
      wall(near, foot),
      wall(far, foot),
      wall(far, Math.min(top(far), EAVE_M)),
      wall(near, Math.min(top(near), EAVE_M)),
    ],
    0.9,
    1.4,
  );
  if (near[4] > GLASS_FROM_M && far[4] > GLASS_FROM_M) {
    batch.quad(
      materials.underside,
      [wall(near, EAVE_M), wall(far, EAVE_M), wall(far, top(far) - 2.1), wall(near, top(near) - 2.1)],
      1,
      1,
    );
    batch.quad(
      materials.glazing,
      [wall(near, top(near) - 2.1), wall(far, top(far) - 2.1), wall(far, top(far)), wall(near, top(near))],
      1,
      1,
    );
  } else
    batch.quad(
      materials.underside,
      [
        wall(near, Math.min(top(near), EAVE_M)),
        wall(far, Math.min(top(far), EAVE_M)),
        wall(far, top(far)),
        wall(near, top(near)),
      ],
      1,
      1,
    );
}

export function drawRoof(ground: Ground, shape: StandShape, materials: StandMaterials): void {
  const fields = Array.from({ length: FIELDS + 1 }, (_, i) => shape.field(i / FIELDS));
  for (let i = 0; i < FIELDS; i++) {
    const near = fields[i];
    const far = fields[i + 1];
    if (!near || !far) continue;
    drawRoofStrip(ground, shape, materials, near, far);
    drawBackWall(ground, shape, materials, near, far);
  }
}
