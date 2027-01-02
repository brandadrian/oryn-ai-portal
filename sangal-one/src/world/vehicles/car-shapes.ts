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
