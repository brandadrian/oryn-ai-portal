import { describe, expect, it } from 'vitest';
import { isInOutline, LineFrame } from '../../src/shared/geometry';

const START = { x: 10, z: 20 };
const FRAMES = {
  east: LineFrame.between(START, { x: 15, z: 20 }),
  south: LineFrame.between(START, { x: 10, z: 22 }),
  west: LineFrame.between(START, { x: 1, z: 20 }),
  north: LineFrame.between(START, { x: 10, z: 7 }),
};

describe('LineFrame', () => {
  // along is the way ahead, across the way to the right
  it.each<[keyof typeof FRAMES, along: number, across: number, x: number, z: number]>([
    ['east', 3, 0, 13, 20],
    ['east', 0, 2, 10, 22],
    ['north', 4, 1, 11, 16],
    ['east', -2, 3, 8, 23],
    ['south', 4, 2, 8, 24],
    ['south', -3, -1, 11, 17],
    ['west', 5, -2, 5, 22],
    ['west', -4, 1, 14, 19],
    ['north', 3, -2, 8, 17],
    ['north', -5, 4, 14, 25],
    ['east', -1, -3, 9, 17],
    ['south', 2, 5, 5, 22],
  ])('%s: %d m ahead and %d m to the right is %d, %d', (name, along, across, x, z) => {
    const frame = FRAMES[name];
    const [foundX, height, foundZ] = frame.at(along, across, 5);
    expect([foundX, height, foundZ]).toEqual([expect.closeTo(x), 5, expect.closeTo(z)]);
    expect(frame.alongOf(x, z)).toBeCloseTo(along);
    expect(frame.acrossOf(x, z)).toBeCloseTo(across);
  });

  it('faces north at 0 and east after a quarter turn', () => {
    expect(LineFrame.facing(START, 0)).toMatchObject({ ux: 0, uz: -1 });
    expect(LineFrame.facing(START, Math.PI / 2).ux).toBeCloseTo(1);
  });

  it('swaps left and right when it is reversed', () => {
    expect(FRAMES.east.reversed().pointAt(3, 2)).toEqual({ x: 7, z: 18 });
    expect(FRAMES.south.reversed().pointAt(3, 2)).toEqual({ x: 12, z: 17 });
  });
});

describe('isInOutline', () => {
  // A U that is open towards the south
  const OUTLINE = [0, 0, 9, 0, 9, 6, 6, 6, 6, 3, 3, 3, 3, 6, 0, 6];
  it.each([
    ['left arm', 1, 5, true],
    ['between the arms', 4.5, 5, false],
    ['upper bar centre', 4.5, 1.5, true],
    ['upper bar right', 8, 2, true],
    ['left leg', 1.5, 4.5, true],
    ['right leg', 7.5, 5, true],
    ['notch', 5, 4.5, false],
    ['outside west', -1, 2, false],
    ['outside south', 5, 7, false],
  ])('%s', (_name, x, z, expected) => {
    expect(isInOutline(OUTLINE, x, z)).toBe(expected);
  });
});
