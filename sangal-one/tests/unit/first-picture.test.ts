import { describe, expect, it } from 'vitest';
import { firstPicture } from '../../src/app/loading/first-picture';

function createWorld(pendingForFrames: number) {
  let frames = 0;
  return {
    drawn: () => frames,
    pendingPictures: () => (frames < pendingForFrames ? 1 : 0),
    nextFrame: () => Promise.resolve(++frames),
    now: () => frames * 1000,
    frames: () => frames,
  };
}

describe('first picture of the city', () => {
  it('waits for the pictures, one drawing with them and one frame more', async () => {
    const world = createWorld(3);
    await firstPicture(world);
    expect(world.frames()).toBe(5);
  });

  it('does not wait forever for a picture', async () => {
    const world = createWorld(Number.POSITIVE_INFINITY);
    await firstPicture(world);
    expect(world.frames()).toBe(10);
  });
});
