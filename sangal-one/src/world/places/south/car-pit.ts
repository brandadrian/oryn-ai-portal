import { DoubleSide, FrontSide, MeshBasicMaterial } from 'three';
import type { HandPlace, Local } from './hand-place';

/** Where the car stands in the upper station. It comes up from behind through the opening in the back wall */
export const PIT = { left: 0.95, right: 3.65, front: -1.75, back: -5.6, top: 79.9 };

/** Slope of the last metres of the way, and how deep the track lies below the floor of the car */
const SLOPE = 0.224;
const TRACK_M = 0.6;
/** The shaft behind the station is seen up to here */
const SHAFT_END = -17;
const SHAFT_HIGH = 3.4;

/** Sloping track of the car and the dark shaft behind the back wall */
export function drawCarPit(place: HandPlace, floorY: number): void {
  const { left, right, front, back } = PIT;
  const carY = (deep: number): number => floorY - (front - deep) * SLOPE;
  const trackY = (deep: number): number => carY(deep) - TRACK_M;
  // Not lit, because the sun would shine into the far end of the shaft
  const dark = new MeshBasicMaterial({ color: 0x1d1f20, side: DoubleSide });
  const strip = (from: number, to: number, corner: (along: number, deep: number) => Local): void => {
    place.quad(dark, [corner(left, from), corner(right, from), corner(right, to), corner(left, to)]);
  };
  strip(front, SHAFT_END, (along, deep) => [along, trackY(deep), deep]);
  strip(back, SHAFT_END, (along, deep) => [along, carY(deep) + SHAFT_HIGH + 0.3, deep]);
  for (const along of [left, right])
    place.quad(dark, [
      [along, trackY(back), back],
      [along, trackY(SHAFT_END), SHAFT_END],
      [along, carY(SHAFT_END) + SHAFT_HIGH + 0.3, SHAFT_END],
      [along, carY(back) + SHAFT_HIGH + 0.3, back],
    ]);
  // Only seen from the hall: the passengers look through it from behind
  const end = new MeshBasicMaterial({ color: 0x0d0e0f, side: FrontSide });
  place.wall(end, [left, right], [trackY(SHAFT_END), carY(SHAFT_END) + SHAFT_HIGH + 0.3], SHAFT_END);
  for (const along of [1.8, 2.8])
    place.beam(
      [along, trackY(front) + 0.1, front],
      [along, trackY(SHAFT_END) + 0.1, SHAFT_END],
      [0.12, 0.07],
      0x7c5644,
    );
  place.box([(left + right) / 2, floorY + 0.03, front + 0.08], [right - left, 0.03, 0.1], 0xe0c04a);
  place.box([right + 0.06, floorY + 1, (front + back) / 2], [0.06, 0.06, front - back], 0x8f979b);
  for (let deep = front; deep > back; deep -= 0.9)
    place.box([right + 0.06, floorY + 0.5, deep], [0.05, 1, 0.05], 0x8f979b);
}
