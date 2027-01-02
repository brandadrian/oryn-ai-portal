// Draws the steel footbridges as on the photos: two girders as high as a room with slanting struts,
// open beams with crosses above, one of them below a glass roof
import type { LineFrame, Position } from '../../../shared/geometry';
import type { Bowl } from './bowl';
import {
  DECK_THICKNESS_M,
  DECK_Y,
  FOOTBRIDGES,
  frameOf,
  lengthOf,
  pierPlaces,
  stairOf,
  type Footbridge,
} from './footbridge-plan';

const STEEL = 0x565a5b;
const DARK_STEEL = 0x3f4344;
const CONCRETE = 0xb3b0a8;
const STEP_COLORS = [0xaaa8a1, 0x9a9891] as const;
const GIRDER_M = 3.3;
const BAY_M = 4.2;
const HANDRAILS_M = [1.1, 0.6];
const PIER_WIDTH_M = 0.7;
const STEP_RISE_M = 0.18;
const BELOW_GROUND_M = 1;
const GLASS = { color: 0xcfe0e2, above: 0.25, ribsPerBay: 3 };

/** Places on one bridge, with the height above its floor */
class Span {
  readonly length: number;
  readonly bays: number;
  readonly edge: number;
  readonly #frame: LineFrame;

  constructor(readonly bridge: Footbridge) {
    this.#frame = frameOf(bridge);
    this.length = lengthOf(bridge);
    this.bays = Math.round(this.length / BAY_M);
    this.edge = bridge.halfWidth;
  }

  at(along: number, across: number, above: number): Position {
    return this.#frame.at(along, across, DECK_Y + above);
  }

  /** Place at the beginning of a bay */
  node(bay: number, across: number, above: number): Position {
    return this.at((bay * this.length) / this.bays, across, above);
  }
}

function drawFloor(bowl: Bowl, span: Span): void {
  const { edge, length, bridge } = span;
  const { concrete } = bowl.materials;
  for (const [above, color] of [
    [0, bridge.floor],
    [-DECK_THICKNESS_M, DARK_STEEL],
  ] as const)
    bowl.quad(concrete, color, {
      corners: [
        span.at(-1, -edge, above),
        span.at(length, -edge, above),
        span.at(length, edge, above),
        span.at(-1, edge, above),
      ],
      uvs: [
        [0, 0],
        [length / 4, 0],
        [length / 4, edge / 2],
        [0, edge / 2],
      ],
    });
}

/** Girder on one side: beams below and above, upright posts and one slanting strut in every bay */
function drawGirder(bowl: Bowl, span: Span, side: number): void {
  const { length, bays } = span;
  const across = side * span.edge;
  const long = (above: number, size: readonly [number, number], color: number): void => {
    bowl.bar(span.at(0, across, above), span.at(length, across, above), size, color);
  };
  long(-DECK_THICKNESS_M / 2, [0.25, DECK_THICKNESS_M + 0.15], STEEL);
  long(GIRDER_M, [0.25, 0.28], STEEL);
  for (const height of HANDRAILS_M) long(height, [0.06, 0.06], STEEL);
  for (let bay = 0; bay <= bays; bay++) {
    bowl.bar(span.node(bay, across, 0), span.node(bay, across, GIRDER_M), [0.16, 0.16], STEEL);
    if (bay === bays) continue;
    const isFirstHalf = bay < bays / 2;
    const [low, high] = isFirstHalf ? [bay + 1, bay] : [bay, bay + 1];
    bowl.bar(span.node(low, across, 0), span.node(high, across, GIRDER_M), [0.13, 0.13], STEEL);
  }
}

function drawTopBeams(bowl: Bowl, span: Span): void {
  const { bays, edge } = span;
  for (let bay = 0; bay <= bays; bay++) {
    bowl.bar(span.node(bay, -edge, GIRDER_M), span.node(bay, edge, GIRDER_M), [0.16, 0.18], STEEL);
    if (bay === bays) continue;
    for (const side of [-1, 1])
      bowl.bar(
        span.node(bay, side * edge, GIRDER_M),
        span.node(bay + 1, -side * edge, GIRDER_M),
        [0.05, 0.05],
        DARK_STEEL,
      );
  }
}

function drawGlassRoof(bowl: Bowl, span: Span): void {
  const { bays, edge, length } = span;
  const y = GIRDER_M + GLASS.above;
  bowl.quad(bowl.materials.canopy, GLASS.color, {
    corners: [span.at(0, -edge, y), span.at(length, -edge, y), span.at(length, edge, y), span.at(0, edge, y)],
  });
  const ribs = bays * GLASS.ribsPerBay;
  for (let rib = 0; rib <= ribs; rib++) {
    const along = (rib * length) / ribs;
    bowl.bar(span.at(along, -edge - 0.2, y), span.at(along, edge + 0.2, y), [0.07, 0.12], STEEL);
  }
}

function drawPiers(bowl: Bowl, bridge: Footbridge): void {
  const top = DECK_Y - DECK_THICKNESS_M;
  for (const { x, z } of pierPlaces(bridge)) {
    const foot = bowl.tools.groundAt(x, z) - BELOW_GROUND_M;
    bowl.part([x, (foot + top) / 2, z], [PIER_WIDTH_M, top - foot, PIER_WIDTH_M], CONCRETE);
  }
}

function drawStair(bowl: Bowl, bridge: Footbridge): void {
  const { frame, length, bottomY } = stairOf(bridge);
  const half = bridge.stair.width / 2;
  const steps = Math.round((DECK_Y - bottomY) / STEP_RISE_M);
  const heightAt = (share: number): number => DECK_Y + (bottomY - DECK_Y) * share;
  for (let i = 0; i < steps; i++) {
    const y = heightAt((i + 0.5) / steps) - 0.12;
    const [from, to] = [(i * length) / steps, ((i + 1) * length) / steps];
    bowl.bar(frame.at(from, 0, y), frame.at(to, 0, y), [half * 2, 0.24], STEP_COLORS[i % 2] ?? CONCRETE);
  }
  for (const side of [-half, half]) {
    for (const [above, size] of [
      [-0.3, [0.14, 0.45]],
      [0.6, [0.05, 0.05]],
      [1.1, [0.07, 0.07]],
    ] as const)
      bowl.bar(frame.at(0, side, DECK_Y + above), frame.at(length, side, bottomY + above), size, STEEL);
    const posts = Math.round(length / 2);
    for (let post = 0; post <= posts; post++) {
      const y = heightAt(post / posts);
      const along = (post * length) / posts;
      bowl.bar(frame.at(along, side, y), frame.at(along, side, y + 1.1), [0.06, 0.06], STEEL);
    }
  }
  const middle = frame.at(length / 2, 0, heightAt(0.5) - 0.4);
  const foot = bowl.tools.groundAt(middle[0], middle[2]) - BELOW_GROUND_M;
  bowl.part([middle[0], (foot + middle[1]) / 2, middle[2]], [0.5, middle[1] - foot, 0.5], CONCRETE);
}

export function drawFootbridges(bowl: Bowl): void {
  for (const bridge of FOOTBRIDGES) {
    const span = new Span(bridge);
    drawFloor(bowl, span);
    for (const side of [-1, 1]) drawGirder(bowl, span, side);
    drawTopBeams(bowl, span);
    if (bridge.hasGlassRoof) drawGlassRoof(bowl, span);
    drawPiers(bowl, bridge);
    drawStair(bowl, bridge);
  }
}
