import {
  GREAT_ARCH_RADIUS_M,
  spanBetween,
  type BridgeShape,
  type GreatArch,
  type Pier,
} from '../../../domain/city/bridge';
import { LineFrame, type Point, type Position } from '../../../shared/geometry';
import type { BridgeFaces } from './bridge-faces';
import { CONCRETE, STEEL, STONE } from './bridge-piers';

const DARK_STONE = 0x9c927f;
const INNER_STONE = 0x8d8472;
const HALF_PIER_M = 1.6;
const ARCH_STEPS = 12;
const TRUSS_STEPS = 14;

/** Concrete arch over the valley, two beams side by side */
export function drawGreatArch(
  faces: BridgeFaces,
  { reach: [left, right] }: BridgeShape,
  arch: GreatArch,
): void {
  const width = right - left;
  for (const side of [-1, 1])
    for (let i = -10; i < 10; i++) {
      const at = (step: number): Position => {
        const along = (step / 10) * GREAT_ARCH_RADIUS_M;
        return arch.middle.at(along, (left + right) / 2 + side * width * 0.3, arch.heightAt(along));
      };
      faces.beam(at(i), at(i + 1), [width * 0.28, 2.2 + Math.abs(i + 0.5) * 0.12], CONCRETE);
    }
}

/** Lower edge of a round arch between two piers */
class StoneArch {
  readonly radius: number;
  readonly #length: number;
  readonly #rise: number;
  readonly #tops: readonly [number, number];

  constructor(length: number, from: Pier, to: Pier) {
    this.#length = length;
    this.#tops = [from.top, to.top];
    this.radius = length / 2 - HALF_PIER_M;
    this.#rise = Math.min(
      this.radius,
      Math.max(1.5, from.top - 1 - Math.min(from.top, to.top) + this.radius),
    );
  }

  topAt(along: number): number {
    const [from, to] = this.#tops;
    return from + ((to - from) * along) / this.#length;
  }

  /** `along` may lie a little beside the edge, where the arch has no height any more. */
  bottomAt(edge: number, along: number): number {
    const share = (along - this.#length / 2) / this.radius;
    const arc =
      Math.abs(share) >= 1
        ? -1
        : this.topAt(along) - 0.9 - this.#rise + this.#rise * Math.sqrt(1 - share * share);
    return Math.max(arc, this.topAt(edge) - 0.9 - this.#rise);
  }
}

/** Wall with a round arch from one pier to the next. `hasPier` is false at the end of the bridge. */
export function drawStoneArch(
  faces: BridgeFaces,
  [left, right]: BridgeShape['reach'],
  [from, to]: readonly [Pier, Pier],
  hasPier: boolean,
): void {
  const { frame, length } = spanBetween(from, to);
  const arch = new StoneArch(length, from, to);
  const edgeOf = (step: number) => length / 2 - arch.radius * Math.cos((step / ARCH_STEPS) * Math.PI);
  for (let step = 0; step < ARCH_STEPS; step++) {
    const [start, end] = [edgeOf(step), edgeOf(step + 1)];
    const startBottom = arch.bottomAt(start, start + 1e-4);
    const endBottom = arch.bottomAt(end, end - 1e-4);
    for (const side of [left, right])
      faces.face(step % 2 ? STONE : DARK_STONE, [
        frame.at(start, side, startBottom),
        frame.at(end, side, endBottom),
        frame.at(end, side, arch.topAt(end)),
        frame.at(start, side, arch.topAt(start)),
      ]);
    faces.face(INNER_STONE, [
      frame.at(start, left, startBottom),
      frame.at(end, left, endBottom),
      frame.at(end, right, endBottom),
      frame.at(start, right, startBottom),
    ]);
  }
  if (!hasPier) return;
  const size = { left, right, foot: from.foot, top: arch.topAt(0), half: HALF_PIER_M, slope: 0.016 };
  faces.pier(new LineFrame(from, frame.ux, frame.uz), size, STONE);
}

/** Steel girder that is deepest in the middle, between two piers */
export function drawTruss(
  faces: BridgeFaces,
  [left, right]: BridgeShape['reach'],
  from: Point & { top: number },
  to: Point & { top: number },
): void {
  const { frame, length } = spanBetween(from, to);
  const at = (step: number, side: number, below: number): Position => [
    from.x + (frame.ux * length * step) / TRUSS_STEPS - frame.uz * side,
    from.top + ((to.top - from.top) * step) / TRUSS_STEPS - 0.2 - below,
    from.z + (frame.uz * length * step) / TRUSS_STEPS + frame.ux * side,
  ];
  const depthAt = (step: number) => 1 + 11.5 * (1 - ((2 * step) / TRUSS_STEPS - 1) ** 2);
  for (const side of [left + 0.3, right - 0.3])
    for (let step = 0; step < TRUSS_STEPS; step++) {
      const upper = (index: number) => at(index, side, 0);
      const lower = (index: number) => at(index, side, depthAt(index));
      faces.beam(lower(step), lower(step + 1), [0.5, 0.6], STEEL);
      faces.beam(upper(step), upper(step + 1), [0.45, 0.6], STEEL);
      if (step) faces.beam(upper(step), lower(step), [0.3, 0.3], STEEL);
      const isFirstHalf = step < TRUSS_STEPS / 2;
      const [top, bottom] = isFirstHalf ? [step, step + 1] : [step + 1, step];
      faces.beam(upper(top), lower(bottom), [0.25, 0.25], STEEL);
    }
  for (let step = 1; step < TRUSS_STEPS; step++)
    faces.beam(
      at(step, left + 0.3, depthAt(step)),
      at(step, right - 0.3, depthAt(step)),
      [0.25, 0.25],
      STEEL,
    );
}
