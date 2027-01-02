import { expect, test, vi } from 'vitest';
import { SignTexture } from '../../src/world/vehicles/sign-texture';

test('the lettering is painted in its share of the size, and its canvas is given back after every painting', () => {
  const pen = { setTransform: vi.fn() };
  const canvas = { width: 0, height: 0, getContext: () => pen };
  const sizes: number[][] = [];
  const upload = (texture: { image: unknown; onUpdate: () => void }) => {
    const { width, height } = texture.image as HTMLCanvasElement;
    sizes.push([width, height]);
    texture.onUpdate();
  };
  const sign = new SignTexture({ share: 0.5, upload }, canvas as unknown as HTMLCanvasElement);
  for (let round = 0; round < 2; round++) {
    const draw = vi.fn();
    sign.repaint(draw);
    expect(draw).toHaveBeenCalledWith(pen);
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
    expect(sign.image).toEqual({ width: 512, height: 256 });
  }
  expect(pen.setTransform).toHaveBeenCalledWith(0.5, 0, 0, 0.5, 0, 0);
  expect(sizes).toEqual([
    [512, 256],
    [512, 256],
  ]);
});
