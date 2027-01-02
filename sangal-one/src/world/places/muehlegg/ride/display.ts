// Small display at a station: where the car is
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { createSurface } from '../../../rendering/materials';
import { createFill, paintTexture, type Context } from '../../../rendering/canvas-texture';

const [WIDTH, HEIGHT] = [256, 64];
const DARK = '#0d0f0e';
const LIGHT = '#58e05a';

function write(context: Context, text: string): void {
  createFill(context)(0, 0, WIDTH, HEIGHT, DARK);
  context.fillStyle = LIGHT;
  context.font = 'bold 38px monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, WIDTH / 2, HEIGHT / 2 + 2, WIDTH - 12);
}

export interface RideDisplay {
  group: Group;
  show: (text: string) => void;
}

/** `place` is the middle of the front: x, height, z and the direction it faces */
export function createRideDisplay(
  [x, y, z, turn]: readonly [number, number, number, number],
  width: number,
): RideDisplay {
  let shown = '';
  const picture = paintTexture(
    WIDTH,
    HEIGHT,
    (context) => {
      write(context, shown);
    },
    { keepCanvas: true },
  );
  const context = (picture.image as HTMLCanvasElement).getContext('2d');
  const group = new Group();
  const height = (width * HEIGHT) / WIDTH;
  const box = new Mesh(new BoxGeometry(width + 0.06, height + 0.06, 0.08), createSurface(null, 0x1b1e1f));
  box.position.z = -0.045;
  group.add(box, new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: picture })));
  group.position.set(x, y, z);
  group.rotation.y = turn;
  return {
    group,
    show: (text) => {
      if (text === shown || !context) return;
      shown = text;
      write(context, text);
      picture.needsUpdate = true;
    },
  };
}
