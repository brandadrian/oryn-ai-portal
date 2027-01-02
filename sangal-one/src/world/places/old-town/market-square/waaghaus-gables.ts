import { ExtrudeGeometry, type Material } from 'three';
import type { Span } from '../../../building-kit/wall-frame';
import { archCurve, shapeOf, type ArchSize } from './arch-shapes';
import { MarketFace, type FaceLine } from './market-face';
import type { MarketSite } from './market-site';
import { drawArchWindow, drawRoundDoor } from './window-parts';

export const GREY = 0x8d8a83;
export const WOOD = 0x74797a;
const DARK = 0x45403a;
const STEPS = 10;
const STEP_UP = 0.7;
const EAVE = 9.55;

/** An arched opening: middle, foot and size */
type Hole = [along: number, up: number, size: ArchSize];

function outlineOf(half: number): [number, number][] {
  const step = (half - 0.95) / STEPS;
  const right: [number, number][] = [
    [-half, 0],
    [half, 0],
  ];
  for (let tread = 0; tread <= STEPS; tread++)
    right.push(
      [half - tread * step, EAVE + tread * STEP_UP],
      [half - (tread < STEPS ? tread + 1 : tread) * step, EAVE + tread * STEP_UP],
    );
  right.pop();
  const left = right
    .slice(2)
    .map(([x, y]): [number, number] => [-x, y])
    .reverse();
  return [...right, ...left];
}

/** Stepped gable with openings; `back` is how far the wall reaches into the house */
function drawGable(
  site: MarketSite,
  line: FaceLine,
  base: number,
  [back, holes]: [number, Hole[]],
): [MarketFace, number] {
  const face = new MarketFace(site, line, base, 'waag');
  const half = face.length / 2 + 0.06;
  const step = (half - 0.95) / STEPS;
  const shape = shapeOf(outlineOf(half));
  for (const [along, up, size] of holes) {
    const [width] = size;
    shape.holes.push(
      shapeOf([
        [along - width, up],
        ...archCurve(size).map(([x, y]): [number, number] => [along + x, up + y]),
        [along + width, up],
      ]),
    );
  }
  const geometry = new ExtrudeGeometry(shape, { depth: 0.3 + back, bevelEnabled: false });
  const uvs = geometry.attributes.uv;
  for (let i = 0; uvs && i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) / 3, uvs.getY(i) / 3);
  face.mesh(geometry, site.tools.kit.materials.whiteWall, [0, 0, -back]);
  for (let tread = 0; tread < STEPS; tread++)
    for (const side of [-1, 1])
      face.part(
        [side * (half - (tread + 0.5) * step + 0.03), EAVE + tread * STEP_UP + 0.05, (0.3 - back) / 2],
        [step + 0.14, 0.1, 0.46 + back],
        DARK,
      );
  face.part([0, EAVE + STEPS * STEP_UP + 0.05, (0.3 - back) / 2], [2.1, 0.12, 0.5 + back], DARK);
  return [face, EAVE + STEPS * STEP_UP];
}

const WINDOW_LAYERS = [
  ['pane', 0.33],
  ['frame', 0.3],
  ['frameFar', 0.33],
  ['sash', 0.33],
] as const;
const layerColor = (kind: string): number => (kind === 'pane' ? 0xdfe6ea : kind === 'sash' ? 0xffffff : GREY);

function drawGableWindow(
  face: MarketFace,
  [along, up]: Span,
  [width, height]: Span,
  extras: [boolean, boolean],
): void {
  const [hasBar, hasShutters] = extras;
  for (const [kind, out] of WINDOW_LAYERS)
    face.part([along, up, out], [width, height, 1], layerColor(kind), 0, kind);
  if (hasBar) face.part([along, up, 0.37], [0.12, height, 0.06], 0xf2f0ea);
  if (hasShutters)
    for (const side of [-1, 1])
      for (const kind of ['shutter', 'shutterFar'])
        face.part([along + side * (width / 2 + 0.42), up, 0.32], [0.7, height * 1.12, 1], WOOD, 0, kind);
}

/** Moon clock and the figure on top of the western gable */
function drawClockAndCrest(face: MarketFace, clockFace: Material, top: number): void {
  const { bodies, tools } = face.site;
  const { ball, cube } = tools.shapes;
  face.part([0, 13.05, 0.36], [2.65, 2.65, 0.14], 0x17493c);
  face.quad(clockFace, [-1.28, 1.28], [11.77, 14.33], 0.44);
  face.part([0, 15.35, 0.36], [0.72, 0.72, 0.1], 0x17493c);
  face.lump(ball, [0, 15.35, 0.46], [0.34, 0.34, 0.34], 0xe4b85e);
  const brown = 0x4c443b;
  face.lump(cube, [0, top + 0.2, -0.05], [1.5, 0.2, 0.7], brown);
  face.lump(cube, [0, top + 0.68, -0.05], [0.95, 0.8, 0.5], brown);
  face.lump(cube, [0, top + 0.68, 0.18], [0.55, 0.6, 0.1], 0x2f2a25);
  face.lump(ball, [0, top + 0.62, 0.24], [0.24, 0.46, 0.12], 0x6b6053);
  face.lump(cube, [0, top + 1.14, -0.05], [1.3, 0.13, 0.66], brown);
  face.lump(bodies.stump(0.05), [0, top + 1.36, -0.05], [1.3, 0.32, 0.66], brown);
  for (const side of [-1, 1]) face.lump(ball, [side * 0.62, top + 0.44, -0.05], [0.3, 0.5, 0.4], brown);
}

/** Western gable at the Bohl */
export function drawWestGable(site: MarketSite, clockFace: Material): void {
  const holes: Hole[] = [
    [-3.85, 0, [1.55, 1.9, 3.45]],
    [3.85, 0, [1.75, 1.95, 3.7]],
  ];
  const [face, top] = drawGable(site, [24.48, -210.18, 19.99, -195.66], -2.95, [0.45, holes]);
  for (const [along, up, size] of holes) drawRoundDoor(face, [along, up, 0.03], size, GREY, 0.34);
  for (const [along, , size] of holes)
    face.lump(site.arches.ring(size, 0.42, 0.1), [along, 0, 0.26], [1, 1, 1], GREY);
  drawArchWindow(face, [0, 4.75], [0.82, 1.1, 1.95], GREY, WOOD);
  drawArchWindow(face, [0, 8.35], [0.78, 1.05, 1.85], GREY, WOOD);
  for (const side of [-1, 1]) {
    drawGableWindow(face, [side * 3.85, 5.5], [1.5, 1.35], [true, true]);
    drawGableWindow(face, [side * 3.75, 9], [0.85, 0.9], [false, false]);
  }
  drawClockAndCrest(face, clockFace, top);
}

/** Eastern gable, built the same way */
export function drawEastGable(site: MarketSite): void {
  const holes: Hole[] = [
    [-3.9, 0, [1.5, 1.7, 3.2]],
    [3.9, 0, [1.5, 1.7, 3.2]],
  ];
  const [face] = drawGable(site, [56.95, -184.47, 58.18, -200.24], -2.2 - 0.75, [0.9, holes]);
  for (const [along, up, size] of holes) {
    drawRoundDoor(face, [along, up, 0.03], size, GREY, 0.3);
    face.lump(site.arches.ring(size, 0.36, 0.1), [along, 0, 0.26], [1, 1, 1], GREY);
  }
  drawArchWindow(face, [0, 5], [0.8, 1.05, 1.85], GREY, WOOD);
  drawArchWindow(face, [0, 8.5], [0.75, 1, 1.75], GREY, WOOD);
  for (const along of [-3.9, 3.9])
    for (const [kind, out] of WINDOW_LAYERS)
      face.part([along, 5.7, out], [1.4, 1.3, 1], layerColor(kind), 0, kind);
}
