import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import { colorNumber } from '../../building-kit/wall-frame';
import type { CityBatch } from '../../building-kit/city-batch';
import type { Material } from 'three';
import type { MeasuredTile } from '../measured-tile';
import { Front, type BuildingSite } from './front';
import type { NeumarktWall } from './walls';

const SLAT_M = 0.42;
const METAL = 0x9aa1a3;
const DARK_METAL = 0x5d6466;
const SKYLIGHT = 0xdfeaec;
const GREEN = 0x6b7a4b;

/** Machine room on a tower: metal louvres with an edge */
export function drawRoofBox(site: BuildingSite, wall: NeumarktWall): void {
  const front = new Front(site, wall);
  const { base, eaves, length } = wall;
  front.mason.with(site.materials.roofBox).face([0, length], [base, eaves], 0);
  const slats = Math.floor((eaves - base - 0.4) / SLAT_M);
  for (let slat = 0; slat < slats; slat++)
    front.near.part(
      'trim',
      [length / 2, base + 0.35 + slat * SLAT_M, 0.07],
      [length, 0.2, 0.07],
      colorNumber(site.facade.roofBoxColor),
    );
  front.mason.part('part', [length / 2, eaves, 0.1], [length + 0.15, 0.18, 0.25], METAL);
}

type RoofDetail = NeumarktContent['roofDetails'][number];

/** Skylights, ventilation and plants on the low roofs */
export function drawRoofDetail(
  batch: CityBatch,
  { type, x, z, height, width, depth }: RoofDetail,
  turn: number,
): void {
  const box = (up: number, size: [number, number, number], color: number, kind = 'part'): void => {
    // Boxes of the kit are placed by their middle
    batch.part(kind, [x, height + up, z], size, turn, color);
  };
  if (type === 'plants') {
    box(0.08, [width, 0.2, depth], GREEN, 'trim');
    box(0.06, [width + 0.3, 0.16, depth + 0.3], METAL, 'trim');
  } else if (type === 'skylight') {
    box(0.2, [width, 0.4, depth], METAL);
    box(0.46, [width - 0.2, 0.14, depth - 0.2], SKYLIGHT, 'trim');
  } else {
    box(0.65, [width, 1.1, depth], METAL);
    box(1.25, [width * 0.7, 0.14, depth * 0.7], DARK_METAL);
    box(0.65, [width + 0.04, 0.7, depth * 0.8], DARK_METAL, 'trim');
  }
}

/** The level triangles of the survey */
export function drawRoofs(batch: CityBatch, roof: Material, tile: MeasuredTile, houseId: string): void {
  let first = 0;
  for (const house of tile.houses) {
    if (String(house.id) === houseId)
      for (let index = first; index < first + house.r; index++) {
        const corners = [0, 3, 6].map((offset): [number, number, number] => {
          const at = index * 9 + offset;
          return [
            tile.cx + (tile.shapes[at] ?? 0) / 50,
            (tile.shapes[at + 1] ?? 0) / 50,
            tile.cz + (tile.shapes[at + 2] ?? 0) / 50,
          ];
        });
        const [one, two, three] = corners;
        if (one && two && three) batch.triangle(roof, [one, two, three]);
      }
    first += house.r;
  }
}
