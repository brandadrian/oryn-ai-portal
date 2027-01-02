import type { Material } from 'three';
import type { Position } from '../../../../shared/geometry';
import { between, clip, sample, shift } from './line-tools';
import type { MarketSite } from './market-site';
import { NORTH_TRACK, SOUTH_TRACK, type Line } from './track-lines';
import { createTrackMaterials, type TrackMaterials } from './track-materials';

const at = ([x, z]: readonly [number, number], y: number): Position => [x, y, z];

/** A strip along a line, its picture repeats every `repeat` metres */
function ribbon(
  site: MarketSite,
  material: Material,
  line: Line,
  [width, y, repeat]: [number, number, number],
): void {
  const left = shift(line, -width / 2);
  const right = shift(line, width / 2);
  let start = 0;
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1] ?? [0, 0];
    const [toX, toZ] = line[i] ?? [0, 0];
    const end = start + Math.hypot(toX - x, toZ - z) / repeat;
    const first = at(left[i - 1] ?? [0, 0], y);
    const second = at(right[i - 1] ?? [0, 0], y);
    const third = at(right[i] ?? [0, 0], y);
    const fourth = at(left[i] ?? [0, 0], y);
    site.batch.triangle(material, [first, second, third], [0, start, 1, start, 1, end]);
    site.batch.triangle(material, [first, third, fourth], [0, start, 1, end, 0, end]);
    start = end;
  }
}

function kerb(site: MarketSite, line: Line, height = 0.26): void {
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1] ?? [0, 0];
    const [toX, toZ] = line[i] ?? [0, 0];
    const middleX = (x + toX) / 2;
    const middleZ = (z + toZ) / 2;
    site.batch.part(
      'part',
      [middleX, site.tools.groundAt(middleX, middleZ) + 0.05, middleZ],
      [Math.hypot(toX - x, toZ - z) + 0.04, height, 0.32],
      [Math.atan2(z - toZ, toX - x), 0],
      0xb5b1a8,
    );
  }
}

/** Road between the platforms */
function drawRoadway(site: MarketSite): void {
  const south = sample(shift(clip(SOUTH_TRACK, -210, 80), 1.7), 70);
  const north = sample(shift(clip(NORTH_TRACK, -210, 80), -1.7), 70);
  for (let i = 1; i < south.length; i++)
    site.batch.quad(
      site.tools.surfaces.street,
      [
        at(south[i - 1] ?? [0, 0], 0),
        at(south[i] ?? [0, 0], 0),
        at(north[i] ?? [0, 0], 0),
        at(north[i - 1] ?? [0, 0], 0),
      ],
      1,
      2,
    );
}

/** Platform at the Bohl */
function drawBohlPlatform(site: MarketSite, { slabs }: TrackMaterials): void {
  const edge = shift(between(SOUTH_TRACK, -54, 9), 1.5);
  for (let i = 1; i < edge.length; i++) {
    const [x, z] = edge[i - 1] ?? [0, 0];
    const [toX, toZ] = edge[i] ?? [0, 0];
    site.batch.quad(
      slabs,
      [
        [x, 0.012, -200.4],
        [toX, 0.012, -200.4],
        [toX, 0.012, toZ],
        [x, 0.012, z],
      ],
      (toX - x) / 4,
      2.4,
    );
  }
  kerb(site, edge);
  kerb(site, [
    [-54, -200.4],
    [-54.2, edge[0]?.[1] ?? 0],
  ]);
  const back: Line = [
    [-54, -200.3],
    [9, -200.3],
  ];
  kerb(site, between(back, -60, 20), 0.14);
}

/** Platform in the middle and the kerbs of the pavements */
function drawMiddlePlatform(site: MarketSite, { slabs }: TrackMaterials): void {
  const near = shift(between(NORTH_TRACK, -52, 10), -1.5);
  const far = shift(between(NORTH_TRACK, -52, 10), -2.7);
  for (let i = 1; i < near.length; i++)
    site.batch.quad(
      slabs,
      [
        at(near[i - 1] ?? [0, 0], 0.012),
        at(near[i] ?? [0, 0], 0.012),
        at(far[i] ?? [0, 0], 0.012),
        at(far[i - 1] ?? [0, 0], 0.012),
      ],
      0.4,
      0.3,
    );
  kerb(site, near);
  kerb(site, far);
  kerb(site, [near[0] ?? [0, 0], far[0] ?? [0, 0]]);
  kerb(site, [near.at(-1) ?? [0, 0], far.at(-1) ?? [0, 0]]);
  const pavement: Line = [
    [-76, -217.3],
    [-67, -218.9],
    [-49, -219.9],
    [-23, -221.9],
    [4, -222.9],
    [12, -222.9],
  ];
  kerb(site, between(pavement, -80, 20));
  kerb(site, shift(between(NORTH_TRACK, -138, -90), -2.6));
  kerb(site, shift(between(SOUTH_TRACK, -132, -88), 2.6));
}

/** Yellow pedestrian crossings */
function drawCrossings(site: MarketSite, { yellow }: TrackMaterials): void {
  for (const [x, z, toX, toZ, count] of [
    [-77.5, -215.6, -75.2, -204.8, 9],
    [-145, -175.6, -139.6, -164.6, 10],
    [14.4, -219.6, 14.4, -210.6, 8],
  ] as const)
    for (let i = 0; i < count; i++) {
      const middleX = x + ((toX - x) * (i + 0.5)) / count;
      const middleZ = z + ((toZ - z) * (i + 0.5)) / count;
      const angle = Math.atan2(-(toX - x), toZ - z);
      const [dx, dz] = [Math.cos(angle) * 1.9, Math.sin(angle) * 1.9];
      const [ex, ez] = [((toX - x) / count) * 0.24, ((toZ - z) / count) * 0.24];
      site.batch.quad(
        yellow,
        [
          [middleX - dx - ex, 0.03, middleZ - dz - ez],
          [middleX - dx + ex, 0.03, middleZ - dz + ez],
          [middleX + dx + ex, 0.03, middleZ + dz + ez],
          [middleX + dx - ex, 0.03, middleZ + dz - ez],
        ],
        1,
        1,
      );
    }
}

const SPANS = [
  [-60, -191, -58, -226.5],
  [-35, -190.5, -35, -225.8],
  [-8, -192, -8, -225.6],
  [12, -192.6, 20.9, -224.6],
  [38, -205.8, 42, -233],
  [-148, -180.2, -142, -160],
  [-122, -196.6, -113, -181.5],
  [-99, -211.6, -91, -193.5],
] as const;
const MASTS = [
  [-142, -160],
  [-113, -181.5],
  [-91, -193.5],
] as const;

/** Overhead wires over both tracks with cross wires and masts */
function drawWires(site: MarketSite): void {
  const { groundAt } = site.tools;
  const wire = (from: Position, to: Position, radius = 0.015): void => {
    site.lumps.rod('draht', [from, to], radius, 0x26292b);
  };
  for (const line of [SOUTH_TRACK, NORTH_TRACK]) {
    const clipped = clip(line, -215, 125);
    for (const offset of [0, 0.62]) {
      const points = shift(clipped, offset);
      for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1] ?? [0, 0];
        const [toX, toZ] = points[i] ?? [0, 0];
        wire([x, groundAt(x, z) + 5.75, z], [toX, groundAt(toX, toZ) + 5.75, toZ]);
      }
    }
  }
  for (const [x, z, toX, toZ] of SPANS)
    wire([x, groundAt(x, z) + 8.2, z], [toX, groundAt(toX, toZ) + 8.2, toZ], 0.013);
  for (const [x, z] of MASTS) {
    site.lumps.add(
      'draht',
      site.bodies.cylinder,
      [
        [x, groundAt(x, z) + 4.2, z],
        [0.2, 8.6, 0.2],
      ],
      0x59605f,
    );
    site.tools.addObstacle({ x, z }, 0.16);
  }
}

/** Tracks, platforms, kerbs, crossings and overhead wires */
export function drawTracks(site: MarketSite): void {
  const materials = createTrackMaterials(site.tools);
  ribbon(site, materials.track, SOUTH_TRACK, [1.62, 0.02, 1.6]);
  ribbon(site, materials.track, NORTH_TRACK, [1.62, 0.02, 1.6]);
  drawRoadway(site);
  drawBohlPlatform(site, materials);
  drawMiddlePlatform(site, materials);
  drawCrossings(site, materials);
  drawWires(site);
}
