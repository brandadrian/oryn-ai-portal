// What the shops put out into the street: clothes racks, stands with cards, and boards
import { pickFrom } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import type { FurnitureTools } from './street-furniture';
import { createPartDrawer, type TurnedPlace } from './turned-box';

const STEEL = 0x8f9496;
const CLOTH_COLORS = [0x2f3f57, 0xe3ddd0, 0x8a3f3f, 0x6f7f6a, 0x1f2226, 0xc9a56a, 0x9fb2c4];
const CARD_COLORS = [0xd8c27a, 0x6fa3c4, 0xc46f5f, 0x7fae78, 0xe9e4d6] as const;
const BOARD_FRAME = 0x2a2c2e;

export function drawClothesRack(
  batch: CityBatch,
  { addObstacle }: Pick<FurnitureTools, 'addObstacle'>,
  place: TurnedPlace,
): void {
  const [x, z] = place;
  const part = createPartDrawer(batch, place);
  for (const side of [-1, 1]) {
    part([side * 0.75, 0.75, 0], [0.04, 1.5, 0.04], STEEL);
    part([side * 0.75, 0.04, 0], [0.05, 0.05, 0.5], STEEL);
  }
  part([0, 1.5, 0], [1.55, 0.04, 0.04], STEEL);
  for (let i = 0; i < 14; i++) {
    // The place decides where the row of colours begins
    const color = CLOTH_COLORS[((i * 5 + Math.trunc(x)) & 63) % CLOTH_COLORS.length] ?? STEEL;
    part([-0.66 + i * 0.1, 1.05 + 0.03 * (i % 3), 0], [0.07, 0.82, 0.42], color);
  }
  addObstacle({ x: x - 0.4, z }, 0.4);
  addObstacle({ x: x + 0.4, z }, 0.4);
}

/** Stand with picture cards on four sides. */
export function drawCardStand(
  batch: CityBatch,
  { random, addObstacle }: Pick<FurnitureTools, 'random' | 'addObstacle'>,
  [x, z]: readonly [number, number],
): void {
  // Neighbouring stands are turned differently, their place is as good as any other number for it
  const turn = x;
  createPartDrawer(batch, [x, z, turn])([0, 0.85, 0], [0.05, 1.7, 0.05], 0x6f7678);
  for (let row = 0; row < 5; row++)
    for (let side = 0; side < 4; side++) {
      const part = createPartDrawer(batch, [x, z, turn + (side * Math.PI) / 2]);
      part([0, 0.45 + row * 0.28, 0.2], [0.34, 0.2, 0.02], pickFrom(CARD_COLORS, random));
    }
  addObstacle({ x, z }, 0.3);
}

export function drawStreetBoard(
  batch: CityBatch,
  { addObstacle }: Pick<FurnitureTools, 'addObstacle'>,
  place: TurnedPlace,
  color: number,
): void {
  const part = createPartDrawer(batch, place);
  part([0, 0.6, 0], [0.62, 1.05, 0.07], BOARD_FRAME);
  for (const front of [-0.045, 0.045]) part([0, 0.64, front], [0.53, 0.86, 0.015], color);
  part([0, 0.04, 0], [0.66, 0.08, 0.42], BOARD_FRAME);
  addObstacle({ x: place[0], z: place[1] }, 0.3);
}
