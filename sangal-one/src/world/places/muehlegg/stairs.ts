import type { Walkways } from '../../../domain/levels/walkways';
import type { Position } from '../../../shared/geometry';
import type { Site } from './site';
import type { SouthPlace } from './south-kit';

const HALF_WIDTH = 1.12;
const HEADROOM = 2.7;
const STEP_RISE = 0.17;
const STEEL = 0x8f979b;
const LAMP = 0xfff3d0;
/** Outer corner of the engine house at the track, and where its end wall goes from there */
const END_WALL = { x: 58.6, z: 279.7, turn: 0.76, width: 5.52 };
/** Height of the end wall at its corners and at the ridge */
const GABLE = { left: 11.8, ridge: 13.5, right: 12, ridgeAt: 3.04, foot: 4 };

interface Flight {
  site: Site;
  /** u goes up the stairs from the hall, w to the brook */
  place: SouthPlace;
  /** Length of the steps, and with the landing at the car */
  steps: number;
  length: number;
  /** Where the stairs leave the engine house */
  exit: number;
  heightAt: (along: number) => number;
}

const between = (from: readonly number[], to: readonly number[]): number =>
  Math.hypot((to[0] ?? 0) - (from[0] ?? 0), (to[2] ?? 0) - (from[2] ?? 0));

function createFlight(site: Site, { floors }: Walkways): Flight | null {
  const stairs = floors.find(({ from, to }) => to[1] - from[1] > 1);
  const landing = floors.find(({ from }) => from.join() === stairs?.to.join());
  if (!stairs || !landing) return null;
  const { from, to } = stairs;
  const steps = between(from, to);
  const [nx, nz] = [Math.sin(END_WALL.turn), Math.cos(END_WALL.turn)];
  const ahead = ((to[0] - from[0]) * nx + (to[2] - from[2]) * nz) / steps;
  return {
    site,
    place: site.south.place(from[0], from[2], Math.atan2(from[2] - to[2], to[0] - from[0])),
    steps,
    length: steps + between(landing.from, landing.to),
    exit: ((END_WALL.x - from[0]) * nx + (END_WALL.z - from[2]) * nz) / ahead,
    heightAt: (along) => from[1] + (to[1] - from[1]) * Math.max(0, Math.min(1, along / steps)),
  };
}

function drawSteps({ place, steps, length, exit, heightAt }: Flight): void {
  const count = Math.round((heightAt(steps) - heightAt(0)) / STEP_RISE);
  const depth = steps / count;
  for (let i = 0; i < count; i++) {
    const middle = (i + 0.5) * depth;
    const top = heightAt(middle);
    const thick = middle > exit ? 1.6 : 0.5;
    place.box(middle, top - thick / 2, 0, depth, thick, 2 * HALF_WIDTH, i % 2 ? 0xa39e92 : 0x9b968a);
    place.box(middle - depth / 2 + 0.03, top + 0.005, 0, 0.06, 0.02, 2 * HALF_WIDTH, 0xe0c04a);
  }
  const top = heightAt(length);
  place.box((steps + length) / 2, top - 0.8, 0, length - steps, 1.6, 2 * HALF_WIDTH, 0xa39e92);
  place.box(length - 0.12, top + 0.01, 0, 0.12, 0.03, 2 * HALF_WIDTH, 0xe0c04a);
}

/** Walls, ceiling and lamps of the stairs inside the engine house */
function drawCorridor({ site, place, exit, heightAt }: Flight): void {
  const { ply, plasterWhite, soffit } = site.materials;
  const [low, high] = [heightAt(0), heightAt(exit)];
  const band = (depth: number, from: number, to: number, material: typeof ply): void => {
    const point = (along: number, y: number): Position => [along, y, depth];
    place.quad(
      material,
      point(0, low + from),
      point(exit, high + from),
      point(exit, high + to),
      point(0, low + to),
      exit / 1.4,
      (to - from) / 1.4,
    );
  };
  for (const side of [-HALF_WIDTH, HALF_WIDTH]) {
    band(side, -0.3, 1.2, ply);
    band(side, 1.2, HEADROOM, plasterWhite);
    const rail = side * 0.94;
    place.beam([0, low + 0.95, rail], [exit, high + 0.95, rail], 0.06, 0.05, STEEL);
  }
  place.quad(
    soffit,
    [0, low + HEADROOM, -HALF_WIDTH],
    [exit, high + HEADROOM, -HALF_WIDTH],
    [exit, high + HEADROOM, HALF_WIDTH],
    [0, low + HEADROOM, HALF_WIDTH],
    7,
    1,
  );
  for (let along = 1.5; along < exit; along += 2.6)
    place.box(along, heightAt(along) + HEADROOM - 0.06, 0, 0.2, 0.06, 1.1, LAMP);
}

/** End wall of the engine house around the opening */
function drawEndWall({ site, heightAt, exit }: Flight, opening: readonly [number, number]): void {
  const { goldBrick } = site.materials;
  const wall = site.south.place(END_WALL.x, END_WALL.z, END_WALL.turn);
  const { left, ridge, right, ridgeAt, foot } = GABLE;
  const roofAt = (along: number): number =>
    along < ridgeAt
      ? left + ((ridge - left) * along) / ridgeAt
      : right + ((ridge - right) * (END_WALL.width - along)) / (END_WALL.width - ridgeAt);
  const floor = heightAt(exit);
  const field = (from: number, to: number, low: number): void => {
    wall.quad(
      goldBrick,
      [from, low, 0],
      [to, low, 0],
      [to, roofAt(to), 0],
      [from, roofAt(from), 0],
      to - from,
      roofAt(from) - low,
    );
  };
  const [from, to] = opening;
  field(0, from, foot);
  field(to, END_WALL.width, foot);
  field(from, ridgeAt, floor + HEADROOM);
  field(ridgeAt, to, floor + HEADROOM);
  wall.wall(goldBrick, from, foot, to, floor - 0.3, 0, 1);
  wall.box((from + to) / 2, floor + HEADROOM, 0, to - from + 0.3, 0.2, 0.3, 0x8f8b80);
}

/** Railing of the open stairs and of the landing at the car */
function drawRailing({ place, steps, length, exit, heightAt }: Flight): void {
  for (const side of [-HALF_WIDTH + 0.04, HALF_WIDTH - 0.04]) {
    for (const up of [0.15, 1.02]) {
      place.beam([exit, heightAt(exit) + up, side], [steps, heightAt(steps) + up, side], 0.05, 0.05, STEEL);
      place.beam(
        [steps, heightAt(steps) + up, side],
        [length, heightAt(length) + up, side],
        0.05,
        0.05,
        STEEL,
      );
    }
    for (let along = exit + 0.1; along < length; along += 0.16)
      place.box(along, heightAt(along) + 0.58, side, 0.02, 0.88, 0.02, STEEL);
  }
}

/** Stairs from the hall through the engine house up to the lower door of the car */
export function drawStairs(site: Site, walkways: Walkways): void {
  const flight = createFlight(site, walkways);
  if (!flight) return;
  drawSteps(flight);
  drawCorridor(flight);
  const [x, , z] = flight.place.W(flight.exit, 0, 0);
  const middle = (x - END_WALL.x) * Math.cos(END_WALL.turn) - (z - END_WALL.z) * Math.sin(END_WALL.turn);
  drawEndWall(flight, [middle - HALF_WIDTH, middle + HALF_WIDTH]);
  drawRailing(flight);
}
