import { CanvasTexture, SRGBColorSpace } from 'three';
import { releaseCanvasAfterUpload } from '../rendering/canvas-memory';
import { PICTURE_SIZE } from './picture-cards';

export interface SignTextureSettings {
  /** Share of the full size: a phone shows the lettering at half the width and height */
  share: number;
  /** Brings a texture to the graphics card at once, also if nothing that carries it is in sight */
  upload: (texture: CanvasTexture) => void;
}

/**
 * The lettering of one vehicle: display, names and number plates. It is painted again for every new line,
 * and its canvas only takes memory while that happens.
 */
export class SignTexture extends CanvasTexture {
  readonly #canvas: HTMLCanvasElement;
  readonly #settings: SignTextureSettings;

  constructor(settings: SignTextureSettings, canvas = document.createElement('canvas')) {
    super(canvas);
    this.#canvas = canvas;
    this.#settings = settings;
    this.colorSpace = SRGBColorSpace;
    this.anisotropy = 4;
  }

  /** `draw` paints in the measures of PICTURE_SIZE, whatever the real size is */
  repaint(draw: (pen: CanvasRenderingContext2D) => void): void {
    const canvas = this.#canvas;
    const { share, upload } = this.#settings;
    canvas.width = PICTURE_SIZE.width * share;
    canvas.height = PICTURE_SIZE.height * share;
    const pen = canvas.getContext('2d');
    if (!pen) return;
    pen.setTransform(share, 0, 0, share, 0, 0);
    draw(pen);
    this.image = canvas;
    this.needsUpdate = true;
    upload(releaseCanvasAfterUpload(this));
  }
}
