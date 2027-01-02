import type { CultureMuseumContent } from '../../../../content/schemas/landmarks';
import type { Facade } from '../facade';
import type { Site } from '../site';
import { SHAFT, type MuseumColors } from './museum-look';
import { terracePlan, type Range } from './terrace-floor';

type Terrace = CultureMuseumContent['terrace'];

const SIDES = [-1, 1] as const;
const FOLIAGE = 0x4c6b35;
/** Reaches below the lowest ground at the terrace */
const FOOT_M = 1;

/** Block from the ground up to `top` */
function drawBlock(
  facade: Facade,
  [left, right]: Range,
  [near, far]: Range,
  top: number,
  color: number,
): void {
  const low = facade.base - FOOT_M;
  facade.put(
    'part',
    [(left + right) / 2, (low + top) / 2, far],
    [right - left, top - low, far - near],
    color,
  );
}

/** Cast-iron lamp with three heads */
function drawLamp(facade: Facade, along: number, out: number, foot: number, iron: number): void {
  facade.put(SHAFT, [along, foot + 1.9, out], [0.16, 3.8, 0.16], iron);
  facade.put('part', [along, foot + 0.3, out + 0.2], [0.4, 0.6, 0.4], iron);
  facade.put('part', [along, foot + 3.7, out + 0.04], [1.2, 0.08, 0.08], iron);
  for (const side of [-0.55, 0, 0.55]) {
    const rise = side ? 4.05 : 4.5;
    facade.put(SHAFT, [along + side, foot + rise, out], [0.34, 0.56, 0.34], 0xf3ecd8);
    facade.put(SHAFT, [along + side, foot + rise + 0.33, out], [0.42, 0.1, 0.42], iron);
  }
}

/** Plinths beside the upper stairs with a bowl of plants on each */
function drawPlinths(facade: Facade, museum: CultureMuseumContent, colors: MuseumColors): void {
  const { floor } = museum.heights;
  const { halfPorchM: outer, halfUpperM: inner, upperFront: front } = terracePlan(museum);
  for (const side of SIDES) {
    const along: Range = side < 0 ? [-outer, -inner] : [inner, outer];
    drawBlock(facade, along, [0, front], floor, colors.base);
    const middle = side * (inner + 1.6);
    facade.put('part', [middle, floor + 0.25, front - 0.4], [1.8, 0.5, 0.8], colors.base);
    facade.put('part', [middle, floor + 0.7, front - 0.5], [1.5, 0.5, 0.6], FOLIAGE);
  }
}

function drawRailing(
  facade: Facade,
  { halfLengthM, depthM, lowerStairsM }: Terrace,
  height: number,
  iron: number,
): void {
  const stairs = lowerStairsM / 2;
  for (const side of SIDES) {
    const middle = (side * (stairs + halfLengthM)) / 2;
    const width = halfLengthM - stairs;
    for (const up of [0.5, 0.95])
      facade.put('part', [middle, height + up, depthM - 0.1], [width, 0.05, 0.05], iron);
    for (let post = 0; post <= 4; post++)
      facade.put(
        'part',
        [middle + (post / 4 - 0.5) * width, height + 0.5, depthM - 0.1],
        [0.05, 1, 0.05],
        iron,
      );
  }
}

function drawName(facade: Facade, site: Site, { halfLengthM, depthM }: Terrace, top: number): void {
  const [left, right, out] = [-halfLengthM + 0.8, -halfLengthM + 6.3, depthM + 0.03];
  const up = top - facade.base;
  site.materials.names.draw(site.faces, 'cultureMuseum', [
    facade.at(left, up - 0.85, out),
    facade.at(right, up - 0.85, out),
    facade.at(right, up - 0.15, out),
    facade.at(left, up - 0.15, out),
  ]);
}

/** Raised terrace with wide lower and narrower upper stairs, lamps and the name on its wall */
export function drawMuseumTerrace(
  facade: Facade,
  site: Site,
  museum: CultureMuseumContent,
  colors: MuseumColors,
): void {
  const { heights, terrace } = museum;
  const plan = terracePlan(museum);
  const { halfLengthM: half, halfLowerM: lower, halfUpperM: upper, halfPorchM: porch } = plan;
  const block = (along: Range, out: Range, top: number): void => {
    drawBlock(facade, along, out, top, colors.base);
  };
  for (const { tread, height } of plan.upper) block([-upper, upper], tread, height);
  for (const { tread, height } of plan.lower) block([-lower, lower], tread, height);
  block([-half, half], [0, plan.lowerBack], heights.terrace);
  block([-half, -lower], [plan.lowerBack, terrace.depthM], heights.terrace);
  block([lower, half], [plan.lowerBack, terrace.depthM], heights.terrace);
  block([-porch, porch], [0, plan.porchFront], heights.floor);
  drawPlinths(facade, museum, colors);

  drawRailing(facade, terrace, heights.terrace, colors.iron);
  for (const side of SIDES)
    drawLamp(facade, side * terrace.lampsM, terrace.depthM - 1, heights.terrace, colors.iron);
  drawName(facade, site, terrace, heights.terrace);
}
