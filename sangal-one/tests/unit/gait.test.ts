import { expect, test } from 'vitest';
import { poseAt, strideLength } from '../../src/domain/people/gait';

const HEIGHT = 1.72;
const LEG = HEIGHT * 0.51;

test('the foot on the ground moves back as far as the body moves forward, so it does not slide', () => {
  // The left leg carries the body while its hip goes from front to back
  const front = poseAt(Math.PI / 2, 1, 0, 1).left.hip;
  const back = poseAt((3 * Math.PI) / 2, 1, 0, 1).left.hip;
  const footMoves = LEG * (Math.sin(back) - Math.sin(front));
  expect(footMoves).toBeCloseTo(strideLength(HEIGHT) / 2, 5);
});

test('arms swing against the legs, and who stands keeps still legs', () => {
  const step = poseAt(Math.PI / 2, 1, 0, 1);
  expect(Math.sign(step.left.hip)).toBe(-Math.sign(step.left.shoulder));
  const standing = poseAt(2, 0, 5, 1);
  expect(Math.abs(standing.left.shoulder)).toBe(0);
  expect(standing.rise).toBeCloseTo(0, 10);
});
