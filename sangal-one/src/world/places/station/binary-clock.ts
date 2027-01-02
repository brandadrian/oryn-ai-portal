import { CanvasTexture, DoubleSide, MeshBasicMaterial, SRGBColorSpace } from 'three';

const WIDTH_PX = 512;
const HEIGHT_PX = 256;
const BITS = 6;

function drawMark(context: CanvasRenderingContext2D, row: number, [x, y]: [number, number]): void {
  if (row === 0) context.arc(x, y, 25, 0, 7);
  else if (row === 1) {
    context.moveTo(x - 22, y - 24);
    context.lineTo(x + 22, y + 24);
    context.moveTo(x + 22, y - 24);
    context.lineTo(x - 22, y + 24);
  } else context.rect(x - 24, y - 24, 48, 48);
}

/** Binary clock in the arrival hall: circles hours, crosses minutes, squares seconds */
export class BinaryClock {
  readonly #canvas = document.createElement('canvas');
  readonly #texture: CanvasTexture;
  readonly material: MeshBasicMaterial;

  constructor() {
    this.#canvas.width = WIDTH_PX;
    this.#canvas.height = HEIGHT_PX;
    this.#texture = new CanvasTexture(this.#canvas);
    this.material = new MeshBasicMaterial({
      map: this.#texture,
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    });
    this.#texture.colorSpace = SRGBColorSpace;
    this.paint();
  }

  /** Shows the time of now */
  paint(): void {
    const context = this.#canvas.getContext('2d');
    if (!context) return;
    const now = new Date();
    context.clearRect(0, 0, WIDTH_PX, HEIGHT_PX);
    context.lineWidth = 10;
    [now.getHours(), now.getMinutes(), now.getSeconds()].forEach((value, row) => {
      for (let bit = 0; bit < BITS; bit++) {
        if (!row && !bit) continue;
        const isOn = (value >> (BITS - 1 - bit)) & 1;
        context.strokeStyle = isOn ? '#2f6bff' : '#6f9fb880';
        context.beginPath();
        drawMark(context, row, [48 + bit * 83, 44 + row * 84]);
        context.stroke();
      }
    });
    this.#texture.needsUpdate = true;
  }
}
