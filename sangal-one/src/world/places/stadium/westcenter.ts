// The shopping centre opposite: glass front, blue-grey corrugated sheet above, orange stair tower
import type { CityBatch } from '../../building-kit/city-batch';
import type { ColoredFaces } from '../place-kit/colored-faces';
import type { DistrictTile } from '../place-kit/district-tile';
import { measuredWallsOf } from '../place-kit/measured-walls';
import type { PlaceWall } from '../place-kit/place-wall';
import type { StadiumMaterials } from './materials';

export const WESTCENTER = '392791893';
const ORANGE = 0xe07a4a;

interface Look {
  batch: CityBatch;
  faces: ColoredFaces;
  materials: StadiumMaterials;
}

function drawTower({ batch }: Look, wall: PlaceWall): void {
  const top = wall.height + 4.6;
  const part = (
    along: number,
    up: number,
    out: number,
    size: readonly [number, number, number],
    color: number,
  ): void => {
    wall.part(batch, 'part', [along, up, out], size, { color });
  };
  part(-3.6, top / 2, 1.4, [1.4, top, 5.6], ORANGE);
  part(1.9, top / 2, 1.4, [5.4, top, 5.6], ORANGE);
  part(-1.85, top / 2, 1.2, [2.2, top - 0.6, 5.4], 0x2e3a40);
  for (let y = 2; y < top; y += 1.9) part(-1.85, y, 1.5, [2.2, 0.09, 5], 0x8f9a9c);
  part(-1.85, top - 0.3, 1.4, [2.3, 0.6, 5.6], ORANGE);
  part(0.5, top + 0.05, 1.4, [8.8, 0.14, 5.8], 0x6b3322);
  for (const sign of [0, 1])
    part(-4.2 + sign * 9, (top + wall.height) / 2, -2, [0.3, top - wall.height, 4], ORANGE);
}

function drawShopFront(
  { batch, faces, materials }: Look,
  wall: PlaceWall,
  [base, step]: readonly [number, number],
): void {
  const { length } = wall;
  const first = -length / 2;
  wall.face(faces, { material: materials.glass, color: 0xe2f2f0 }, [first, length / 2], [base + 0.4, step], {
    out: 0.08,
    across: 2.6,
    up: 2.6,
  });
  wall.part(batch, 'part', [0, base + 0.2, 0.1], [length, 0.5, 0.3], { color: 0x6f7476 });
  const count = Math.max(1, Math.round(length / 5.2));
  for (let i = 0; i <= count; i++)
    wall.part(
      batch,
      'part',
      [first + (i * length) / count, (base + step) / 2, 0.12],
      [0.18, step - base, 0.24],
      {
        color: 0x4f5c5e,
      },
    );
  wall.part(batch, 'part', [0, step, 0.25], [length + 0.2, 0.25, 0.5], { color: 0x4d5d68 });
}

export function drawWestcenter(tile: DistrictTile, look: Look): void {
  const { batch, faces, materials } = look;
  for (const wall of measuredWallsOf(tile, WESTCENTER)) {
    if (wall.height < 3) continue;
    const { length, height, isRaised } = wall;
    const first2 = -length / 2;
    const second = length / 2;
    const base2 = isRaised ? 0 : Math.max(0, -17 - wall.base);
    const step2 = isRaised ? base2 : base2 + (height - base2) * 0.6;
    if (!isRaised) drawShopFront(look, wall, [base2, step2]);
    wall.face(faces, { material: materials.clad, color: 0x8fb0c8 }, [first2, second], [step2, height + 0.9], {
      out: 0.14,
      across: 3,
      up: 3,
    });
    wall.part(batch, 'part', [0, height + 0.9, 0.1], [length + 0.1, 0.22, 0.4], { color: 0x4d6474 });
    if (Math.abs(length - 11.4) < 0.2 && wall.centre.x < -5395) drawTower(look, wall);
  }
}
