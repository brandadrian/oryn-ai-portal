import type { Texture } from 'three';

/** Gives the memory of a canvas back at once. Without this, phones keep it until the browser cleans up. */
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * The graphics card has its own copy after the upload, so the painted canvas is not needed any more.
 * Not for pictures that are painted again later, such as the destination board of a bus.
 */
export function releaseCanvasAfterUpload<Painted extends Texture>(texture: Painted): Painted {
  const canvas = texture.image as HTMLCanvasElement;
  texture.onUpdate = () => {
    texture.source.data = { width: canvas.width, height: canvas.height };
    texture.onUpdate = () => undefined;
    releaseCanvas(canvas);
  };
  return texture;
}
