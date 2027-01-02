// The shapes of the cars and vans (FR-122), drawn by tools/models/car.py. Each fits the room that its kind
// of vehicle takes in the traffic, at most a little longer

/** Looks of models.json, in the order in which vehicles take them */
export const CAR_SHAPES = {
  car: ['car-small', 'car-hatch', 'car-estate', 'car-saloon', 'car-suv'],
  van: ['car-van', 'car-box-van', 'car-lorry'],
} as const;

/** The own car is always the same one */
const OWN_SHAPE = 'car-hatch';

export function shapeOf(kind: string, group: keyof typeof CAR_SHAPES, count: number): string {
  if (kind === 'eigen') return OWN_SHAPE;
  const shapes = CAR_SHAPES[group];
  return shapes[count % shapes.length] ?? OWN_SHAPE;
}

/** Kinds of parked cars that stand in one tile, so that few shapes are drawn at once */
const KINDS_PER_TILE = 3;

/** Shapes of the cars parked in one tile. Every seventh one is a van where there is room for it */
export function parkedShapes(tile: number, hasRoom: readonly boolean[]): string[] {
  const { car } = CAR_SHAPES;
  return hasRoom.map((isRoomy, i) => {
    if (isRoomy && (i + tile) % 7 === 3) return PARKED_VAN;
    return car[(tile + (i % KINDS_PER_TILE)) % car.length] ?? OWN_SHAPE;
  });
}
export const PARKED_VAN = 'car-van';
