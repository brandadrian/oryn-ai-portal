import type { MeshStandardMaterial } from 'three';
import type { PitchContent } from '../../../content/schemas/espenmoos';
import type { Position } from '../../../shared/geometry';
import { cornersOf } from './pitch-place';
import { block, heightAt, put, type Ground } from './site';
import type { StandMaterials } from './stand-materials';

type Spot = readonly [x: number, z: number];

interface Line {
  from: Spot;
  to: Spot;
  height: number;
  /** Rail of a tube, high ball net or fence */
  kind: 'rail' | 'net' | 'fence';
  material?: MeshStandardMaterial;
  /** Segments that are left open */
  gates?: readonly number[];
}

const colorOf = (kind: Line['kind']): number => (kind === 'rail' ? 0xe4e7e5 : 0x4f6a58);

interface Run {
  line: Line;
  length: number;
  count: number;
  turn: number;
}

function drawPosts(ground: Ground, { line: { from, to, height, kind }, count, turn }: Run): void {
  const thickness = kind === 'net' ? 0.12 : 0.055;
  for (let i = 0; i <= count; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / count;
    const z = from[1] + ((to[1] - from[1]) * i) / count;
    const y = heightAt(ground, x, z);
    if (kind === 'net' && i % 3) continue;
    put(ground, 'part', [x, y + height / 2, z], [thickness, height, thickness], {
      turn,
      color: colorOf(kind),
    });
  }
}

/** Face, top rail and obstacles of one segment */
function drawSegment(
  ground: Ground,
  { line: { from, to, height, kind, material }, length, count, turn }: Run,
  i: number,
): void {
  const [start, end] = [i, i + 1].map((j): Position => {
    const x = from[0] + ((to[0] - from[0]) * j) / count;
    const z = from[1] + ((to[1] - from[1]) * j) / count;
    return [x, heightAt(ground, x, z), z];
  }) as [Position, Position];
  const lifted = ([x, y, z]: Position, lift: number): Position => [x, y + lift, z];
  if (material)
    ground.batch.quad(
      material,
      [lifted(start, 0.05), lifted(end, 0.05), lifted(end, height), lifted(start, height)],
      kind === 'net' ? 15 : 11,
      kind === 'net' ? height * 5 : height * 3.6,
    );
  if (kind !== 'net')
    put(
      ground,
      'part',
      [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2 + height, (start[2] + end[2]) / 2],
      [length / count, 0.055, 0.055],
      { turn, tilt: Math.atan2(end[1] - start[1], length / count), color: colorOf(kind) },
    );
  for (let j = 0; j < 6; j++)
    block(ground, start[0] + ((end[0] - start[0]) * j) / 6, start[2] + ((end[2] - start[2]) * j) / 6, 0.16);
}

/** Rails and nets along a line. Fences are obstacles. */
function drawLine(ground: Ground, line: Line): void {
  const { from, to, gates = [] } = line;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const run: Run = {
    line,
    length,
    count: Math.max(1, Math.round(length / 3)),
    turn: -Math.atan2(to[1] - from[1], to[0] - from[0]),
  };
  drawPosts(ground, run);
  for (let i = 0; i < run.count; i++) if (!gates.includes(i)) drawSegment(ground, run, i);
}

const ORIGIN: Spot = [0, 0];

export function drawFences(
  ground: Ground,
  [lawn, artificial]: readonly [PitchContent, PitchContent],
  materials: StandMaterials,
): void {
  const rail = (from: Spot, to: Spot, gates: readonly number[]): Line => ({
    from,
    to,
    height: 1.05,
    kind: 'rail',
    gates,
  });
  const net = (from: Spot, to: Spot, gates: readonly number[] = []): Line => ({
    from,
    to,
    height: 5,
    kind: 'net',
    material: materials.net,
    gates,
  });
  const fence = (from: Spot, to: Spot, gates: readonly number[] = []): Line => ({
    from,
    to,
    height: 1.9,
    kind: 'fence',
    material: materials.fence,
    gates,
  });
  const [northWest = ORIGIN, northEast = ORIGIN, southEast = ORIGIN, southWest = ORIGIN] = cornersOf(
    lawn,
    3.1,
    (side) => (side > 0 ? 0.6 : 0),
  );
  const [first = ORIGIN, second = ORIGIN, third = ORIGIN, fourth = ORIGIN] = cornersOf(
    artificial,
    2.9,
    () => 0.3,
  );
  const lines = [
    rail(northWest, northEast, [8, 17, 26]),
    rail(northEast, southEast, [11]),
    rail(southWest, northWest, [11]),
    net(first, second),
    net(second, third, [2, 3]),
    net(fourth, first, [2, 3]),
    rail(fourth, third, [7, 8, 22, 23]),
    fence([1572.5, -1501], [1603, -1552], [0, 8]),
    fence([1603, -1552], [1513, -1605]),
  ];
  for (const line of lines) drawLine(ground, line);
}
