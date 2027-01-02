import type { Position } from '../../shared/geometry';
import type { BodyCollector } from './body-collector';

type Profile = readonly (readonly [radius: number, height: number])[];

export interface StoneFigure {
  height: number;
  color: number;
  turn?: number;
  /** A robe down to the ground, otherwise narrow clothes */
  hasRobe?: boolean;
  /** Ends of the left and the right arm, as parts of the height */
  hands?: readonly [left: Position, right: Position];
}

// prettier-ignore
const ROBE: Profile = [
  [0.17, 0], [0.15, 0.08], [0.125, 0.3], [0.12, 0.48], [0.105, 0.6], [0.13, 0.74], [0.1, 0.8], [0.045, 0.83], [0.04, 0.86],
];
// prettier-ignore
const CLOTHES: Profile = [
  [0.13, 0], [0.15, 0.1], [0.14, 0.3], [0.135, 0.46], [0.09, 0.58], [0.105, 0.7], [0.12, 0.76], [0.09, 0.81], [0.04, 0.84], [0.04, 0.86],
];
const HANGING_HANDS: readonly [Position, Position] = [
  [-0.2, 0.5, 0.08],
  [0.2, 0.5, 0.08],
];

/** Simple standing statue. */
export function addStoneFigure(bodies: BodyCollector, at: Readonly<Position>, figure: StoneFigure): void {
  const { height, color, turn = 0, hasRobe = true, hands = HANGING_HANDS } = figure;
  bodies.within(at, { size: [height, height, height], turn }, () => {
    bodies.lathe(hasRobe ? ROBE : CLOTHES, 14, color, [0, 0, 0], { size: [1, 1, 0.72] });
    if (hasRobe) addFolds(bodies, color);
    bodies.add('ball', color, [0, 0.915, 0], { size: [0.115, 0.15, 0.125] });
    for (const [index, hand] of hands.entries()) addArm(bodies, color, index ? 1 : -1, hand);
  });
}

function addFolds(bodies: BodyCollector, color: number): void {
  for (let i = 0; i < 7; i++) {
    const angle = -1.2 + i * 0.4;
    const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
    bodies.limb([sine * 0.155, 0.02, cosine * 0.115], [sine * 0.09, 0.6, cosine * 0.07], 0.018, color, 0.01);
  }
}

function addArm(bodies: BodyCollector, color: number, side: number, hand: Position): void {
  const [x, y, z] = hand;
  const shoulder: Position = [side * 0.115, 0.76, 0];
  const elbow: Position = [
    (shoulder[0] + x) / 2 + side * 0.05,
    (shoulder[1] + y) / 2 - 0.04,
    (shoulder[2] + z) / 2 + 0.02,
  ];
  bodies.limb(shoulder, elbow, 0.033, color, 0.028).limb(elbow, hand, 0.028, color, 0.02);
}
