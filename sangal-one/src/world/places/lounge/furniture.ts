import type { Material } from 'three';
import type { LoungeContent } from '../../../content/schemas/lounge';
import type { Position } from '../../../shared/geometry';
import { addSeat, blockOutline, capsuleOutline, roundOutline } from './seat-shapes';
import { addCar, addSofa, addVase } from './soft-things';
import type { LoungeSite } from './site';

const FOUNTAIN_CORNERS = 56;
const JET_STEPS = 14;
type Capsule = LoungeContent['chairs'][number];
type Block = LoungeContent['benches'][number];

/** Obstacles along a line, close enough that nobody walks through */
function addRow(
  site: LoungeSite,
  [fromX, fromZ]: readonly [number, number],
  [toX, toZ]: readonly [number, number],
  radius: number,
): void {
  const count = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / radius);
  for (let i = 0; i <= count; i++)
    site.addObstacle(fromX + ((toX - fromX) * i) / count, fromZ + ((toZ - fromZ) * i) / count, radius);
}

function addCapsule(site: LoungeSite, { from, to, widths, height, bumps, obstacle }: Capsule): void {
  addSeat(site.mesh, site.tools.groundAt, { outline: capsuleOutline(from, to, widths), height, bumps });
  addRow(site, from, to, obstacle);
}

function addBlock(site: LoungeSite, { from, to, width, height }: Block): void {
  addSeat(site.mesh, site.tools.groundAt, { outline: blockOutline(from, to, width), height, isWall: true });
  addRow(site, from, to, width * 0.5);
}

/** Fountain with bumps, a jet of water out of the northern one */
function drawFountain(site: LoungeSite, water: Material): void {
  const { fountain } = site.place;
  const groundAt = site.tools.groundAt;
  const outline = roundOutline(fountain.outline, FOUNTAIN_CORNERS);
  const [middleX, middleZ] = addSeat(site.mesh, groundAt, {
    outline,
    height: fountain.height,
    bumps: fountain.bumps,
    isBasin: true,
  });
  for (let i = 0; i < FOUNTAIN_CORNERS; i++) {
    const inner = ([x, z]: [number, number]): [number, number] => [
      middleX + (x - middleX) * 0.9,
      middleZ + (z - middleZ) * 0.9,
    ];
    const [first, second] = [
      inner(outline[i] ?? [0, 0]),
      inner(outline[(i + 1) % FOUNTAIN_CORNERS] ?? [0, 0]),
    ];
    const level = groundAt(middleX, middleZ) + 0.42;
    site.batch.triangle(
      water,
      [
        [middleX, level, middleZ],
        [first[0], level, first[1]],
        [second[0], level, second[1]],
      ],
      [middleX / 3, middleZ / 3, first[0] / 3, first[1] / 3, second[0] / 3, second[1] / 3],
    );
  }
  const { from, reach } = fountain.jet;
  const along = (share: number): Position => [
    from[0] + share * reach[0],
    groundAt(middleX, middleZ) + 1.3 + 1.9 * share - 2.8 * share * share,
    from[1] + share * reach[1],
  ];
  for (let i = 0; i < JET_STEPS; i++) {
    const [start, end] = [along(i / JET_STEPS), along((i + 1) / JET_STEPS)];
    const length = Math.hypot(end[0] - start[0], end[2] - start[2]);
    site.batch.part(
      'trim',
      [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2],
      [Math.hypot(length, end[1] - start[1]) * 0.85, 0.03, 0.03],
      [-Math.atan2(end[2] - start[2], end[0] - start[0]), Math.atan2(end[1] - start[1], length)],
      0xf3f8f9,
    );
  }
  for (const [x, z, radius] of fountain.obstacles) site.addObstacle(x, z, radius);
}

/** Table with an oval top */
function drawTable(site: LoungeSite): void {
  const {
    at: [x, z],
    turn,
  } = site.place.table;
  const ground = site.tools.groundAt(x, z);
  const ring = (share: number, up: number): Position[] =>
    Array.from({ length: 36 }, (_, i) => {
      const [along, across] = [
        2.1 * share * Math.cos((i * Math.PI) / 18),
        0.82 * share * Math.sin((i * Math.PI) / 18),
      ];
      return [
        x + along * Math.cos(turn) - across * Math.sin(turn),
        ground + up,
        z + along * Math.sin(turn) + across * Math.cos(turn),
      ];
    });
  site.mesh.add(
    [ring(0.02, 0.68), ring(0.9, 0.68), ring(0.99, 0.72), ring(1, 0.75), ring(0.97, 0.79), ring(0.02, 0.79)],
    true,
  );
  const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
  addSeat(site.mesh, site.tools.groundAt, {
    outline: blockOutline([x - 0.9 * cosine, z - 0.9 * sine], [x + 0.9 * cosine, z + 0.9 * sine], 0.42, 0.1),
    height: 0.7,
    isWall: true,
  });
  addRow(site, [x - 1.4 * cosine, z - 1.4 * sine], [x + 1.4 * cosine, z + 1.4 * sine], 0.65);
}

/** Loungers and sofas around the fountain, benches along the walls, the vase and the car under rubber */
export function drawFurniture(site: LoungeSite, water: Material): void {
  const { place } = site;
  drawFountain(site, water);
  for (const lounger of place.loungersAtFountain) addCapsule(site, lounger);
  const sofa = place.sofa.profile.map(([back, up]): [number, number] => [back - 0.1, up]);
  for (const point of addSofa(site.mesh, site.tools.groundAt, [place.sofa.curve, sofa]))
    site.addObstacle(point.x, point.z - 0.2, 0.75);
  drawTable(site);
  for (const chair of place.chairs) addCapsule(site, chair);
  for (const bench of place.benches) addBlock(site, bench);
  for (const chair of place.yardChairs) addCapsule(site, chair);
  for (const bench of place.wallBenches) addBlock(site, bench);
  const [vaseX, vaseZ] = place.vase.at;
  addVase(site.mesh, [vaseX, vaseZ, site.tools.groundAt(vaseX, vaseZ) + place.vase.lift]);
  const {
    at: [carX, carZ],
    turn,
  } = place.car;
  addCar(site.mesh, site.tools.groundAt, [carX, carZ, turn]);
}
