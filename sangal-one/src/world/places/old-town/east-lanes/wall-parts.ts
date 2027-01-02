import type { HouseWall } from './house-wall';

const IRON = 0x24262a;

/** Walled ground floor with round arches */
export function drawArcade(wall: HouseWall, count: number, color: number, width: number, ring = color): void {
  const step = wall.length / count;
  const { groundFloor } = wall;
  wall.add('part', [0, groundFloor / 2, 0.15], [wall.length, groundFloor, 0.4], color);
  wall.add('part', [0, groundFloor + 0.02, 0.2], [wall.length + 0.06, 0.2, 0.5], ring);
  for (let index = 0; index < count; index++) {
    const along = (index + 0.5) * step - wall.length / 2;
    const archWidth = Math.min(width, step * 0.74);
    const archHeight = Math.min(groundFloor * 0.84, archWidth * 1.75);
    wall.add('arch', [along, archHeight / 2 + 0.1, 0.37], [archWidth, archHeight / 1.9, 1], 0xd0d4d4);
    wall.add('ring', [along, archHeight / 2 + 0.1, 0.33], [archWidth, archHeight / 1.9, 0.8], ring);
    wall.add('part', [along, archHeight * 0.55, 0.37], [archWidth, 0.07, 0.06], 0x4a4a46);
    wall.add('part', [along, archHeight * 0.3, 0.37], [0.07, archHeight * 0.55, 0.06], 0x4a4a46);
  }
}

/** Stone balcony with an iron railing on floor `floor` */
export function drawBalcony(
  wall: HouseWall,
  [along, floor]: readonly [along: number, floor: number],
  width: number,
  depth: number,
  color: number,
): void {
  const y = wall.groundFloor + 0.1 + wall.floorHeight * floor;
  wall.add('part', [along, y, depth / 2], [width, 0.16, depth], color);
  wall.add('part', [along, y + 1, depth], [width, 0.06, 0.06], IRON);
  const bars = Math.round(width / 0.17);
  for (let bar = 0; bar <= bars; bar++)
    wall.add(
      'trim',
      [along + (bar / bars - 0.5) * (width - 0.04), y + 0.54, depth],
      [0.03, 0.92, 0.03],
      IRON,
    );
  for (const side of [-1, 1]) {
    wall.add('part', [along + (side * width) / 2, y + 1, depth / 2], [0.05, 0.06, depth], IRON);
    for (let bar = 0; bar < 4; bar++)
      wall.add(
        'trim',
        [along + (side * width) / 2, y + 0.54, (depth * (bar + 0.5)) / 4],
        [0.03, 0.92, 0.03],
        IRON,
      );
    wall.add('part', [along + side * width * 0.36, y - 0.26, depth * 0.3], [0.2, 0.36, depth * 0.6], color);
  }
}

/** Wooden balcony over the whole front */
export function drawWoodenBalcony(wall: HouseWall): void {
  const y = wall.groundFloor + 0.2;
  wall.add('part', [0, y, 0.5], [wall.length, 0.14, 1], 0x5c4230);
  wall.add('part', [0, y + 0.95, 1], [wall.length, 0.1, 0.08], 0x5c4230);
  const bars = Math.round(wall.length / 0.16);
  for (let bar = 0; bar <= bars; bar++)
    wall.add('trim', [(bar / bars - 0.5) * (wall.length - 0.1), y + 0.5, 1], [0.11, 0.86, 0.04], 0x6e5038);
}
