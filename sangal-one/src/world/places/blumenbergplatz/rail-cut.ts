import type { Material } from 'three';
import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import type { Position } from '../../../shared/geometry';
import type { Random } from '../../../shared/random';
import { paintTexture } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';
import { LEVELS, type GroundPainter } from './ground-painter';
import type { Levels, Pair } from './levels';
import { DARK, drawTube, type StreetSite } from './street-site';
import { drawRetainingWall, type WallMaterials } from './walls';

const TRACK_BED_M = -1.25;
const TRACKS_END = 68;
const MAST = 0x747c80;
const FENCE = 0x5d6466;
const PORTAL = { top: 3.7, depth: -3 };

interface RailSite {
  site: StreetSite;
  painter: GroundPainter;
  levels: Levels;
  walls: WallMaterials;
  railCut: BlumenbergplatzContent['railCut'];
}

/** Parapet of concrete with fence panels on the wall */
function drawParapet({ site, levels, walls }: RailSite): void {
  const { top, foot } = levels.railCut;
  for (let i = 1; i < foot.length; i++) {
    const [x, z] = foot[i - 1] ?? [0, 0];
    const [toX, toZ] = foot[i] ?? [0, 0];
    const y = levels.terrainAt(...(top[i - 1] ?? [0, 0])) + 0.1;
    const toY = levels.terrainAt(...(top[i] ?? [0, 0])) + 0.1;
    const length = Math.hypot(toX - x, toZ - z);
    const panels = 2;
    const turn = Math.atan2(-(toZ - z), toX - x);
    site.batch.quad(
      walls.concrete,
      [
        [x, y, z],
        [toX, toY, toZ],
        [toX, toY + 0.95, toZ],
        [x, y + 0.95, z],
      ],
      length / 3,
      0.4,
    );
    site.body.moveTo([0, 0, 0]);
    drawTube(
      site,
      [
        [x, y + 0.97, z],
        [toX, toY + 0.97, toZ],
      ],
      0.09,
      0xbdbcb4,
    );
    for (let j = 0; j < panels; j++) {
      const share = (j + 0.5) / panels;
      site.body
        .moveTo([x + (toX - x) * share, y + (toY - y) * share, z + (toZ - z) * share], turn)
        .add('cube', 0xcfc2a4, [0, 1.62, 0], { size: [length / panels - 0.14, 1.15, 0.03] })
        .add('cube', FENCE, [-length / panels / 2, 1.6, 0], { size: [0.07, 1.35, 0.07] });
    }
  }
}

/** Portal across both tracks, with a black opening and a fence on top */
function drawPortal({ site, painter, levels, walls }: RailSite): void {
  const point = (along: number, across: number): Pair => levels.railPoint(along, across);
  const [start, end] = [point(4.3, 1.4), point(4.2, 9.4)];
  const top = PORTAL.top;
  const at = (share: number, y: number): Position => [
    start[0] + (end[0] - start[0]) * share,
    y,
    start[1] + (end[1] - start[1]) * share,
  ];
  for (const [from, to, bottom, upper] of [
    [0, 0.07, PORTAL.depth, top],
    [0.93, 1, PORTAL.depth, top],
    [0, 1, 3, top + 1],
  ] as const)
    site.batch.quad(
      walls.concrete,
      [at(from, bottom), at(to, bottom), at(to, upper), at(from, upper)],
      (to - from) * 2.6,
      (upper - bottom) / 3,
    );
  const [opening, openingEnd] = [point(2, 1.4), point(2, 9.4)];
  site.batch.quad(createPlacedSurface(null, 0x0b0c0d), [
    [opening[0], -3, opening[1]],
    [openingEnd[0], -3, openingEnd[1]],
    [openingEnd[0], 3, openingEnd[1]],
    [opening[0], 3, opening[1]],
  ]);
  for (let i = 0; i <= 8; i++) drawTube(site, [at(i / 8, top + 1), at(i / 8, top + 2.3)], 0.03, FENCE);
  for (const y of [1.3, 1.75, 2.25]) drawTube(site, [at(0, top + y), at(1, top + y)], 0.018, FENCE);
  for (let across = 1.6; across < 9.6; across += 0.55) {
    const [x, z] = point(4.2, across);
    site.tools.addObstacle({ x, z }, 0.3);
  }
  painter.area(
    painter.materials.sidewalk,
    [
      point(-3.2, -0.5),
      point(-3.2, 9.4),
      point(4.1, 9.4),
      point(4.1, 2.4),
      point(4.1, -0.9),
      point(-2.9, -0.9),
    ],
    LEVELS.sidewalk + 0.004,
  );
}

const createBallast = (random: Random): Material =>
  createPlacedSurface(
    paintTexture(256, 256, (_context, fill) => {
      fill(0, 0, 256, 256, '#6b6259');
      for (let i = 0; i < 2600; i++) {
        const light = 70 + random() * 80;
        fill(
          random() * 256,
          random() * 256,
          3,
          3,
          `rgb(${(light + 10) | 0},${light | 0},${(light - 8) | 0})`,
        );
      }
    }),
    0xd9d2c8,
  );

/** Ballast, sleepers, rails and the wire over each of the two tracks */
function drawTracks({ site, levels, railCut }: RailSite, random: Random): void {
  const point = (along: number, across: number): Pair => levels.railPoint(along, across);
  const at = (along: number, across: number, y: number): Position => {
    const [x, z] = point(along, across);
    return [x, y, z];
  };
  const ballast = createBallast(random);
  const y = TRACK_BED_M;
  for (let along = 2; along < TRACKS_END; along += 6)
    site.batch.quad(
      ballast,
      [at(along, 1.6, y), at(along + 6, 1.6, y), at(along + 6, 8.4, y), at(along, 8.4, y)],
      2,
      2,
    );
  const direction = railCut.along;
  const turn = Math.atan2(-direction[1], direction[0]);
  for (const track of [3.5, 6.7]) {
    for (let along = 3; along < TRACKS_END; along += 0.62)
      site.batch.part('trim', at(along, track, y + 0.07), [0.24, 0.12, 2.3], [turn, 0], 0x5d5148);
    for (const side of [-0.55, 0.55])
      drawTube(site, [at(2.2, track + side, y + 0.2), at(TRACKS_END, track + side, y + 0.2)], 0.05, 0x8d7f74);
    drawTube(site, [at(2.2, track, y + 5.2), at(TRACKS_END, track, y + 5.2)], 0.012, DARK);
  }
}

/** Yokes of the overhead line across both tracks */
function drawYokes({ site, levels }: RailSite): void {
  const y = TRACK_BED_M;
  for (const along of [7, 26, 46, 66]) {
    const [start, end] = [levels.railPoint(along, 2.1), levels.railPoint(along, 8.5)];
    for (const [x, z] of [start, end])
      drawTube(
        site,
        [
          [x, y - 0.5, z],
          [x, y + 7.2, z],
        ],
        0.1,
        MAST,
      );
    for (const height of [6.6, 7.1])
      drawTube(
        site,
        [
          [start[0], y + height, start[1]],
          [end[0], y + height, end[1]],
        ],
        0.05,
        MAST,
      );
    const at = (share: number, height: number): Position => [
      start[0] + (end[0] - start[0]) * share,
      y + height,
      start[1] + (end[1] - start[1]) * share,
    ];
    for (let i = 0; i < 8; i++)
      drawTube(site, [at(i / 8, i % 2 ? 7.1 : 6.6), at((i + 1) / 8, i % 2 ? 6.6 : 7.1)], 0.025, MAST);
  }
}

function drawHut(
  site: StreetSite,
  { at: [x, z], groundAt, turn }: BlumenbergplatzContent['railCut']['hut'],
): void {
  site.body
    .moveTo([x, site.groundAt(...groundAt), z], turn)
    .add('cube', 0xb9b4a8, [0, 1.1, 0], { size: [2.6, 2.2, 2.4] })
    .add('cube', 0xb23a30, [0, 2.3, 0], { size: [3, 0.18, 2.8] });
  site.tools.addObstacle({ x, z }, 1.7);
}

/** Rail cut: rough stone wall with a concrete parapet and fence panels, tunnel portal, two tracks */
export function drawRailCut(rail: RailSite, random: Random): void {
  const { site, painter, levels, walls } = rail;
  const { top, foot } = levels.railCut;
  drawRetainingWall(site, levels, levels.railCut, { material: walls.rubble, footAt: () => -3, above: 0.05 });
  for (let i = 1; i < foot.length; i++) {
    const [footStart, footEnd] = [foot[i - 1] ?? [0, 0], foot[i] ?? [0, 0]];
    painter.area(
      painter.materials.sidewalk,
      [
        top[i - 1] ?? [0, 0],
        top[i] ?? [0, 0],
        [footEnd[0] - 0.12, footEnd[1] - 0.1],
        [footStart[0] - 0.12, footStart[1] - 0.1],
      ],
      LEVELS.sidewalk,
    );
  }
  painter.line(top, { width: 0.24, material: painter.materials.kerb, height: LEVELS.kerb });
  drawParapet(rail);
  drawPortal(rail);
  drawTracks(rail, random);
  drawYokes(rail);
  drawHut(site, rail.railCut.hut);
}
