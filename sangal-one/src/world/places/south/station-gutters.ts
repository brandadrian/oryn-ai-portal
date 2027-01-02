import type { Position } from '../../../shared/geometry';
import { drawBeam } from './hand-place';
import type { HandPlace } from './hand-place';
import type { SouthSite } from './site';

const FLOOR = 77.15;
const WHITE_METAL = 0x9aa0a2;
const PIPE = 0x6a5a4c;
const RAFTER = 0x5d4a3e;

/** Ends of the gutter and the two points higher up the roof */
type Edge = readonly [Position, Position, Position, Position];

const EDGES: readonly Edge[] = [
  [
    [185, 81, 557.3],
    [192.4, 81, 555.4],
    [183.3, 84.2, 550.7],
    [190.7, 84.2, 549],
  ],
  [
    [179.6, 79.9, 557.3],
    [184.9, 79.9, 555.9],
    [178.1, 82.7, 551.7],
    [183.3, 82.7, 550.5],
  ],
  [
    [191.9, 79.95, 554.1],
    [206.4, 79.9, 550.3],
    [190.9, 82.7, 548.4],
    [205, 82.7, 544.6],
  ],
];

const between = (from: Position, to: Position, share: number, lift: number): Position => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share + lift,
  from[2] + (to[2] - from[2]) * share,
];

/** Gutter with snow guard */
function drawEaveEdge({ batch }: SouthSite, [left, right, upperLeft, upperRight]: Edge): void {
  drawBeam(batch, left, right, [0.14, 0.16], PIPE);
  for (const lift of [0.1, 0.24])
    drawBeam(
      batch,
      between(left, upperLeft, 0.22, lift),
      between(right, upperRight, 0.22, lift),
      [0.035, 0.035],
      WHITE_METAL,
    );
  for (let index = 0; index <= 10; index++) {
    const start = between(left, upperLeft, 0.22, 0);
    const end = between(right, upperRight, 0.22, 0);
    drawBeam(
      batch,
      between(start, end, index / 10, 0),
      between(start, end, index / 10, 0.26),
      [0.03, 0.05],
      WHITE_METAL,
    );
  }
}

/** Gutters, snow guards and downpipe */
export function drawGutters(site: SouthSite, place: HandPlace): void {
  const { batch } = site;
  for (const edge of EDGES) drawEaveEdge(site, edge);
  drawBeam(batch, [183.35, 84.12, 550.75], [185.05, 80.95, 557.25], [0.2, 0.08], RAFTER);
  drawBeam(batch, [190.7, 84.12, 549], [192.4, 80.95, 555.35], [0.2, 0.08], RAFTER);
  drawBeam(batch, [178.15, 82.6, 551.8], [179.65, 79.85, 557.25], [0.18, 0.08], RAFTER);
  place.beam([0.0, 80.85, 0.9], [-0.9, 80.3, -0.3], [0.11, 0.11], PIPE);
  place.beam([-0.05, 80.2, -0.3], [-0.05, FLOOR, -0.3], [0.1, 0.1], PIPE);
}
