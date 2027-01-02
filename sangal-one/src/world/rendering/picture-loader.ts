import { ImageLoader, SRGBColorSpace, Texture } from 'three';
import { releaseCanvasAfterUpload } from './canvas-memory';

interface PictureOptions {
  /** Wider pictures are scaled down before they go to the graphics card */
  maxWidth: number;
  onLoad?: () => void;
}

/** Size that fits into the given width, with the same proportions. */
export function fitWidth(width: number, height: number, maxWidth: number): { width: number; height: number } {
  const scale = Math.min(1, maxWidth / width);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

let pending = 0;

/** Number of pictures that are still on their way. A failed one no longer counts. */
export const pendingPictures = (): number => pending;

/** Loads a picture as a colour texture. The texture can be used at once and fills itself later. */
export function loadPicture(url: string, { maxWidth, onLoad }: PictureOptions): Texture {
  const texture = new Texture();
  texture.colorSpace = SRGBColorSpace;
  pending++;
  const arrived = () => {
    pending--;
  };
  new ImageLoader().load(
    url,
    (image) => {
      arrived();
      if (image.width <= maxWidth) {
        texture.image = image;
      } else {
        texture.image = scaleDown(image, maxWidth);
        releaseCanvasAfterUpload(texture);
      }
      texture.needsUpdate = true;
      onLoad?.();
    },
    undefined,
    arrived,
  );
  return texture;
}

function scaleDown(image: HTMLImageElement, maxWidth: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, fitWidth(image.width, image.height, maxWidth));
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
