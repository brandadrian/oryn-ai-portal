import { sharedLiveBoard } from '../../../transit/live-board';
import { Plane, type Extent, type Vec3 } from './plane';
import type { GrabenWork } from './work';

const GLASS = 0xe9f0f2;
const SHELTER = 0x4a5053;
/** As in content/2027/buses.json */
const STOP_NAME = 'Poststrasse';

function drawPanes(plane: Plane, foot: number): void {
  for (const along of [-1.15, 1.15]) {
    plane.part([along, foot + 1.3, 0.03], [2.1, 1.9, 1], GLASS, 'pane');
    plane.side([along, foot + 1.3, -0.0], [2.1, 1.9, 1], GLASS, 'pane', Math.PI);
  }
  for (const end of [-1, 1]) {
    plane.side([end * 2.3, foot + 1.3, 0.75], [1.2, 1.9, 1], GLASS, 'pane', Math.PI / 2);
    plane.side([end * 2.3, foot + 1.3, 0.75], [1.2, 1.9, 1], GLASS, 'pane', -Math.PI / 2);
  }
}

/** Bus shelter of Poststrasse with its display */
export function drawBusShelter(work: GrabenWork): void {
  const plane = new Plane(work.site, work.letters, [-230.8, -52.1, -226.4, -54.5], [0, 3]);
  const foot = plane.foot(0, 0);
  const part = ([along, up, out]: Vec3, size: Extent, color: number, kind?: string): void => {
    plane.part([along, foot + up, out], size, color, kind);
  };
  for (const along of [-2.3, 0, 2.3]) {
    part([along, 1.25, 0.05], [0.08, 2.5, 0.08], SHELTER);
    plane.stop(along, 0, 0.15);
  }
  part([0, 2.55, 0.75], [5.2, 0.14, 1.75], SHELTER);
  part([0, 2.46, 0.72], [5, 0.05, 1.6], 0xd9dbd8);
  drawPanes(plane, foot);
  part([-0.6, 0.46, 0.55], [2.4, 0.06, 0.4], 0x6b4b33);
  for (const along of [-1.5, 0.3]) part([along, 0.22, 0.5], [0.06, 0.44, 0.3], SHELTER);
  part([1.5, 1.35, 0.14], [1.1, 1.5, 0.05], 0xf1efe8);
  plane.text('Fahrplan', [1.5, foot + 1.95, 0.18], 0.14, '#2b3337');
  part([3.2, 1.7, 1.1], [0.1, 3.4, 0.1], 0x9aa0a2);
  // Parts of walls have no back, this board is seen from both sides
  plane.box([3.2, foot + 3.1 - plane.foot(3.2, 1.15), 1.15], [1.3, 0.68, 0.14], 0x1b1d1e);
  const { material } = sharedLiveBoard(STOP_NAME, { bus: STOP_NAME });
  for (const side of [-1, 1])
    plane.quad(
      material,
      [3.2 - side * 0.62, 3.2 + side * 0.62],
      [foot + 2.79, foot + 3.41],
      1.15 + side * 0.08,
      [1, 1],
    );
  plane.stop(3.2, 1.05, 0.15);
}

/** Traffic light with its lamps and button */
function drawSignal(work: GrabenWork, [x, z, turn]: readonly [number, number, number]): void {
  const { batch, tools } = work.site;
  const { cylinder, ball, cube } = tools.shapes;
  const part = (
    [along, up, out]: [number, number, number],
    size: [number, number, number],
    color: number,
    body = cube,
  ): void => {
    batch.box(
      [
        x + along * Math.cos(turn) + out * Math.sin(turn),
        up,
        z - along * Math.sin(turn) + out * Math.cos(turn),
      ],
      size,
      color,
      turn,
      body,
    );
  };
  part([0, 1.6, 0], [0.12, 3.2, 0.12], 0x8f9698, cylinder);
  part([0, 2.9, 0.12], [0.32, 0.95, 0.24], 0x191b1c);
  [0xff3a2a, 0x4a3a14, 0x123f22].forEach((color, i) => {
    part([0, 3.18 - i * 0.28, 0.25], [0.2, 0.2, 0.03], color, ball);
  });
  part([-0.24, 2.5, 0], [0.24, 0.5, 0.2], 0x191b1c);
  part([0, 1.05, 0.1], [0.13, 0.2, 0.1], 0xe8c62e);
  tools.addObstacle({ x, z }, 0.16);
}

/** Round sign with one letter or arrow on a post */
function drawBlueSign(
  work: GrabenWork,
  { text, x, z, turn }: { text: string; x: number; z: number; turn: number },
): void {
  const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
  const plane = new Plane(work.site, work.letters, [x - cosine, z + sine, x + cosine, z - sine], [0, 1]);
  const foot = work.site.tools.groundAt(x, z);
  const up = 2.3;
  plane.part([0, foot + up / 2 + 0.3, 0.03], [0.07, up + 0.6, 0.07], 0x8f9698);
  plane.part([0, foot + up, 0.09], [0.55, 0.55, 0.04], 0xf3f3ef);
  plane.part([0, foot + up, 0.1], [0.5, 0.5, 0.04], 0x2456a8);
  plane.text(text, [0, foot + up, 0.13], 0.36, '#ffffff', { font: 'bold $ Arial' });
  work.site.tools.addObstacle({ x, z }, 0.12);
}

/** Traffic lights at the crossings and the signs of the Pärkli */
export function drawSignals(work: GrabenWork): void {
  for (const signal of work.content.signals) drawSignal(work, signal);
  for (const sign of work.content.blueSigns) drawBlueSign(work, sign);
}
