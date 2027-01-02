import { CanvasTexture } from 'three';
import { expect, test } from 'vitest';
import { releaseCanvasAfterUpload } from '../../src/world/rendering/canvas-memory';
import { fitWidth } from '../../src/world/rendering/picture-loader';

test('the canvas is released once the graphics card has the picture', () => {
  const canvas = { width: 512, height: 64 };
  const texture = releaseCanvasAfterUpload(new CanvasTexture(canvas as HTMLCanvasElement));
  expect(canvas.width).toBe(512);
  texture.onUpdate();
  expect(canvas).toEqual({ width: 0, height: 0 });
  expect(texture.image).toEqual({ width: 512, height: 64 });
});

test('wide pictures shrink in proportion, small ones stay', () => {
  expect(fitWidth(4400, 2800, 2200)).toEqual({ width: 2200, height: 1400 });
  expect(fitWidth(1024, 512, 2200)).toEqual({ width: 1024, height: 512 });
});
