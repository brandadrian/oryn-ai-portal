import type { CityBatch } from '../../building-kit/city-batch';
import type { FurnitureTools } from './street-furniture';

type Place = readonly [x: number, z: number];
const POST = 0x3a3f42;
const HOOD = 0x2c3033;
const LIGHT = 0xfff1cf;
/** Cables are searched up to this length on each side */
const LONGEST_CABLE_M = 16;

export function drawStreetLamp(
  batch: CityBatch,
  { shapes, addObstacle }: Pick<FurnitureTools, 'shapes' | 'addObstacle'>,
  [x, z]: Place,
): void {
  const disc = (up: number, width: number, height: number, color: number) => {
    batch.box([x, up, z], [width, height, width], color, 0, shapes.cylinder);
  };
  disc(2.3, 0.11, 4.6, POST);
  disc(0.3, 0.2, 0.6, POST);
  disc(4.72, 0.62, 0.12, HOOD);
  disc(4.6, 0.42, 0.14, LIGHT);
  addObstacle({ x, z }, 0.14);
}

/** Direction in which the houses on both sides are closest, with the distance to them. */
function findCable([x, z]: Place, isHouse: (x: number, z: number) => boolean) {
  let best: { turn: number; right: number; left: number } | null = null;
  for (let i = 0; i < 12; i++) {
    const turn = (i * Math.PI) / 12;
    const [right, left] = [1, -1].map((side) => {
      let distance = 0;
      const isFree = () =>
        !isHouse(x + side * Math.cos(turn) * distance, z - side * Math.sin(turn) * distance);
      while (distance < LONGEST_CABLE_M && isFree()) distance += 0.25;
      return distance;
    }) as [number, number];
    const isHeld = Math.max(right, left) < LONGEST_CABLE_M;
    if (isHeld && (!best || right + left < best.right + best.left)) best = { turn, right, left };
  }
  return best;
}

/** Lamp on a cable across the street. Without houses on both sides there is none. */
export function drawHangingLamp(
  batch: CityBatch,
  { shapes }: Pick<FurnitureTools, 'shapes'>,
  [x, z]: Place,
  isHouse: (x: number, z: number) => boolean,
): void {
  const cable = findCable([x, z], isHouse);
  if (!cable) return;
  const { turn, right, left } = cable;
  const middle = (right - left) / 2;
  batch.box(
    [x + middle * Math.cos(turn), 6.4, z - middle * Math.sin(turn)],
    [right + left, 0.025, 0.025],
    0x24282a,
    turn,
  );
  batch.box([x, 6.15, z], [0.5, 0.34, 0.5], HOOD, 0, shapes.cone);
  batch.box([x, 5.98, z], [0.3, 0.08, 0.3], LIGHT, 0, shapes.cylinder);
}
