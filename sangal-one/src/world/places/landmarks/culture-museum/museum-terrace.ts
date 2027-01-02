import type { CultureMuseumContent } from '../../../../content/schemas/landmarks';
import type { Solid } from '../../../../domain/city/tile';
import { LineFrame } from '../../../../shared/geometry';
import type { Facade } from '../facade';
import type { Site } from '../site';
import { ORDER_OUT_M, SHAFT, TREAD_M, type MuseumColors } from './museum-look';

type Range = readonly [from: number, to: number];
type Terrace = CultureMuseumContent['terrace'];

const SIDES = [-1, 1] as const;
const WALL_M = 0.35;
const FOLIAGE = 0x4c6b35;
/** Reaches below the lowest ground at the terrace */
const FOOT_M = 1;

/** The terrace before the front: how it looks and where it can be walked on */
class TerraceBuilder {
  readonly #facade: Facade;
  readonly #site: Site;

  constructor(facade: Facade, site: Site) {
    this.#facade = facade;
    this.#site = site;
  }

  /** Block from the ground up to `top` */
  block([left, right]: Range, [near, far]: Range, top: number, color: number): void {
    const low = this.#facade.base - FOOT_M;
    this.#facade.put(
      'part',
      [(left + right) / 2, (low + top) / 2, far],
      [right - left, top - low, far - near],
      color,
    );
  }

  /** Area that the player can walk on at this height */
  walkable([left, right]: Range, [near, far]: Range, height: number): void {
    const [x, , z] = this.#facade.at((left + right) / 2, 0, (near + far) / 2);
    const [nextX, , nextZ] = this.#facade.at((left + right) / 2 + 1, 0, (near + far) / 2);
    const frame = LineFrame.between({ x, z }, { x: nextX, z: nextZ });
    (this.#site.tile.decks ??= []).push({
      frame,
      halfLength: (right - left) / 2,
      halfWidth: (far - near) / 2,
      height,
    });
  }

  /** Nobody walks through here */
  solid([left, right]: Range, [near, far]: Range): void {
    const corners = [
      [left, near],
      [right, near],
      [right, far],
      [left, far],
    ].map(([along = 0, out = 0]) => this.#facade.at(along, 0, out));
    const xs = corners.map(([x]) => x);
    const zs = corners.map(([, , z]) => z);
    const solid: Solid = [
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...zs),
      Math.max(...zs),
      corners.flatMap(([x, , z]) => [x, z]),
    ];
    this.#site.tile.solids.push(solid);
  }

  /** Steps that rise towards the house, the lowest one ends at `far` */
  stairs(width: number, far: number, [low, high]: Range, steps: number, color: number): void {
    const across: Range = [-width / 2, width / 2];
    for (let i = 0; i < steps; i++) {
      const top = low + ((i + 1) * (high - low)) / steps;
      const tread: Range = [far - (i + 1) * TREAD_M, far - i * TREAD_M];
      this.block(across, tread, top, color);
      this.walkable(across, tread, top);
    }
  }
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
function drawPlinths(
  build: TerraceBuilder,
  facade: Facade,
  museum: CultureMuseumContent,
  colors: MuseumColors,
  front: number,
): void {
  const { heights, terrace, columns } = museum;
  const outer = (columns.count * columns.stepM) / 2;
  const inner = terrace.upperStairsM / 2;
  for (const side of SIDES) {
    const along: Range = side < 0 ? [-outer, -inner] : [inner, outer];
    build.block(along, [0, front], heights.floor, colors.base);
    build.solid(along, [ORDER_OUT_M, front]);
    const middle = side * (inner + 1.6);
    facade.put('part', [middle, heights.floor + 0.25, front - 0.4], [1.8, 0.5, 0.8], colors.base);
    facade.put('part', [middle, heights.floor + 0.7, front - 0.5], [1.5, 0.5, 0.6], FOLIAGE);
  }
}

/** Walls around the terrace: seen as its edge, and nobody falls off or walks in from below */
function encloseTerrace(build: TerraceBuilder, { halfLengthM, depthM, lowerStairsM }: Terrace): void {
  const stairs = lowerStairsM / 2;
  for (const side of SIDES) {
    const front: Range = side < 0 ? [-halfLengthM, -stairs] : [stairs, halfLengthM];
    const end: Range = side < 0 ? [-halfLengthM - WALL_M, -halfLengthM] : [halfLengthM, halfLengthM + WALL_M];
    build.solid(front, [depthM, depthM + WALL_M]);
    build.solid(end, [0, depthM + WALL_M]);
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
  site.faces.quad(site.materials.cultureMuseum, 0xffffff, [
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
  const { heights, terrace, columns } = museum;
  const { halfLengthM, depthM, lowerStairsM, upperStairsM, steps, lampsM } = terrace;
  const build = new TerraceBuilder(facade, site);
  const flight = steps * TREAD_M;
  const upperFront = ORDER_OUT_M + 0.3 + flight;
  const stairs = lowerStairsM / 2;
  const ground = heights.terrace - (heights.floor - heights.terrace);

  // The stairs come first, because the first walkable area at a place counts
  build.stairs(upperStairsM, upperFront, [heights.terrace, heights.floor], steps, colors.base);
  build.stairs(lowerStairsM, depthM, [ground, heights.terrace], steps, colors.base);
  build.block([-halfLengthM, halfLengthM], [0, depthM - flight], heights.terrace, colors.base);
  for (const [from, to] of [
    [-halfLengthM, -stairs],
    [stairs, halfLengthM],
  ] as const)
    build.block([from, to], [depthM - flight, depthM], heights.terrace, colors.base);
  const porch = (columns.count * columns.stepM) / 2;
  build.block([-porch, porch], [0, ORDER_OUT_M + 0.3], heights.floor, colors.base);
  drawPlinths(build, facade, museum, colors, upperFront);
  build.walkable([-upperStairsM / 2, upperStairsM / 2], [ORDER_OUT_M, ORDER_OUT_M + 0.3], heights.floor);
  walkAroundPlinths(build, museum, upperFront);
  build.solid([-facade.length / 2, facade.length / 2], [0, ORDER_OUT_M]);
  encloseTerrace(build, terrace);

  drawRailing(facade, terrace, heights.terrace, colors.iron);
  for (const side of SIDES) drawLamp(facade, side * lampsM, depthM - 1, heights.terrace, colors.iron);
  drawName(facade, site, terrace, heights.terrace);
}

/** The terrace around the plinths, which stay solid */
function walkAroundPlinths(
  build: TerraceBuilder,
  { heights, terrace, columns }: CultureMuseumContent,
  upperFront: number,
): void {
  const { halfLengthM, depthM } = terrace;
  const outer = (columns.count * columns.stepM) / 2;
  build.walkable([-halfLengthM, halfLengthM], [upperFront, depthM], heights.terrace);
  build.walkable([-halfLengthM, -outer], [ORDER_OUT_M, upperFront], heights.terrace);
  build.walkable([outer, halfLengthM], [ORDER_OUT_M, upperFront], heights.terrace);
}
