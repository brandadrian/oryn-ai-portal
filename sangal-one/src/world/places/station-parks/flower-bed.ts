// High flower bed: a low wall around earth, full of leaves and summer flowers
import type { ParkContent } from '../../../content/schemas/station-parks';
import { pickFrom } from '../../../shared/random';
import { LEAF, placeOn, type ParkSite } from './park-site';

const WALL = { height: 0.45, thick: 0.1, color: 0xb1ada2 };
const EARTH = 0x4a3a2b;
const LEAVES = [0x4c7432, 0x3b5f27, 0x6b8d3a, 0x7c9a55] as const;
const FLOWERS = [0x8a5fb0, 0xd9748f, 0xf3ecd8, 0xe3b53c] as const;
const LEAVES_PER_M2 = 7;
const FLOWERS_PER_M2 = 9;

export function drawFlowerBed(site: ParkSite, { from, to, width }: ParkContent['beds'][number]): void {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dz);
  const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
  const { place, ground } = placeOn(site, middle, Math.atan2(-dz, dx));
  const [half, side] = [length / 2, width / 2];
  const { height, thick, color } = WALL;
  for (const end of [-1, 1]) {
    // The walls reach into the ground, which is not level
    place.box([0, ground + height / 2 - 0.15, end * side], [length + thick, height + 0.3, thick], color);
    place.box([end * half, ground + height / 2 - 0.15, 0], [thick, height + 0.3, width], color);
  }
  place.box([0, ground + height - 0.07, 0], [length, 0.06, width], EARTH);

  const { random } = site;
  const spread = (reach: number): number => (random() * 2 - 1) * (reach - 0.2);
  const area = length * width;
  for (let leaf = 0; leaf < area * LEAVES_PER_M2; leaf++) {
    const size = 0.3 + random() * 0.25;
    place.part(
      LEAF,
      [spread(half), ground + height + size * 0.3, spread(side)],
      [size, size * 1.2, size],
      pickFrom(LEAVES, random),
      random() * Math.PI,
    );
  }
  for (let flower = 0; flower < area * FLOWERS_PER_M2; flower++)
    place.part(
      LEAF,
      [spread(half), ground + height + 0.25 + random() * 0.28, spread(side)],
      [0.1, 0.09, 0.1],
      pickFrom(FLOWERS, random),
    );
  place.solid(site.tile, [-half, half], [-side, side]);
}
