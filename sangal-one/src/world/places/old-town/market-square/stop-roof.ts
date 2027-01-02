import { CatmullRomCurve3, TubeGeometry, Vector3, type MeshStandardMaterial } from 'three';
import type { Position } from '../../../../shared/geometry';
import { createPlacedSurface, createSurface } from '../../../rendering/materials';
import { addMesh } from '../../../rendering/meshes';
import type { MarketSite } from './market-site';

const FIELDS = 34;
const WHITE = 0xf1f3ee;

type Curve = (share: number) => Position;

const bow = (share: number): number => Math.sin(Math.PI * share);
const across = (share: number): number => -37.3 + 32.2 * share;
const southZ = (share: number): number => -204 - 1.5 * share + 2.95 * bow(share);
const northZ = (share: number): number => -208.8 - 1.4 * share;

interface Roof {
  height: (share: number) => number;
  beam: Curve;
  arch: Curve;
  free: Curve;
}

function roofCurves(site: MarketSite): Roof {
  const height = (share: number): number => site.tools.groundAt(across(share), -206);
  return {
    height,
    beam: (share) => [across(share), height(share) + 2.35 + 0.6 * bow(share), southZ(share)],
    arch: (share) => [
      across(share),
      height(share) + 2.35 + 3.1 * bow(share),
      southZ(share) + 0.25 * bow(share),
    ],
    free: (share) => [
      across(share) - 1.1 * (1 - share) + 0.9 * share,
      height(share) + 2.75 + 1.75 * bow(share),
      northZ(share),
    ],
  };
}

function drawTubes(site: MarketSite, { beam, arch, free }: Roof): void {
  for (const [curve, radius] of [
    [beam, 0.14],
    [arch, 0.19],
    [free, 0.06],
  ] as const) {
    const points = Array.from({ length: 17 }, (_, i) => new Vector3(...curve(i / 16)));
    addMesh(
      site.scene,
      new TubeGeometry(new CatmullRomCurve3(points), 40, radius, 7),
      createSurface(null, WHITE),
    );
  }
}

/** Rib from the beam up to the arch */
function drawRib(site: MarketSite, { beam, arch }: Roof, share: number, white: MeshStandardMaterial): void {
  const [x, y, z] = beam(share);
  const [toX, toZ, toDepth] = arch(share);
  const lean = (share - 0.5) * 0.5;
  for (const side of [-0.06, 0.06])
    site.batch.quad(
      white,
      [
        [x - 0.1, y, z + side],
        [x + 0.1, y, z + side],
        [toX + lean + 0.27, toZ, toDepth + side],
        [toX + lean - 0.27, toZ, toDepth + side],
      ],
      1,
      1,
    );
  for (const side of [-1, 1])
    site.batch.quad(
      white,
      [
        [x + side * 0.1, y, z - 0.06],
        [x + side * 0.1, y, z + 0.06],
        [toX + lean + side * 0.27, toZ, toDepth + 0.06],
        [toX + lean + side * 0.27, toZ, toDepth - 0.06],
      ],
      1,
      1,
    );
}

function drawCover(site: MarketSite, roof: Roof, white: MeshStandardMaterial): void {
  const { beam, free } = roof;
  for (let i = 0; i <= FIELDS; i++) {
    const share = i / FIELDS;
    site.lumps.rod('bohl', [beam(share), free(share)], 0.05, WHITE);
    if (i > 1 && i < FIELDS - 1 && i % 2 === 0) drawRib(site, roof, share, white);
    if (i < FIELDS) {
      const next = (i + 1) / FIELDS;
      site.batch.quad(site.glass.clear, [beam(share), beam(next), free(next), free(share)], 1, 1);
    }
  }
}

function drawEnds(site: MarketSite, { beam, height }: Roof): void {
  const { cylinder } = site.bodies;
  for (const share of [0, 1]) {
    const [x, y, z] = beam(share);
    site.lumps.rod(
      'bohl',
      [
        [x, height(share) - 0.1, z],
        [x, y + 0.1, z],
      ],
      0.16,
      WHITE,
      cylinder,
    );
    site.lumps.add(
      'bohl',
      cylinder,
      [
        [x, height(share) + 0.06, z],
        [0.8, 0.14, 0.8],
      ],
      0xb9bbb6,
    );
    site.tools.addObstacle({ x, z }, 0.32);
  }
}

/** One field of the windbreak with glass and the bench behind it */
function drawPanel(site: MarketSite, { beam, height }: Roof, [share, next]: [number, number]): void {
  const [x, y, z] = beam(share);
  const [toX, toZ, toDepth] = beam(next);
  const { clear } = site.glass;
  const { cube } = site.tools.shapes;
  site.batch.quad(
    clear,
    [
      [x, height(share) + 0.3, z - 0.2],
      [toX, height(next) + 0.3, toDepth - 0.2],
      [toX, height(next) + 1.25, toDepth + 0.1],
      [x, height(share) + 1.25, z + 0.1],
    ],
    1,
    1,
  );
  site.batch.quad(
    clear,
    [
      [x, height(share) + 1.25, z + 0.1],
      [toX, height(next) + 1.25, toDepth + 0.1],
      [toX, toZ, toDepth],
      [x, y, z],
    ],
    1,
    1,
  );
  const turn = Math.atan2(z - toDepth, toX - x);
  const middle = (x + toX) / 2;
  site.lumps.add(
    'bohl',
    cube,
    [
      [middle, height(share) + 0.46, (z + toDepth) / 2 - 0.62],
      [Math.hypot(toX - x, toDepth - z) + 0.02, 0.07, 0.42],
    ],
    0xe8e9e3,
    [turn],
  );
  site.lumps.add(
    'bohl',
    cube,
    [
      [middle, height(share) + 0.2, (z + toDepth) / 2 - 0.6],
      [0.08, 0.44, 0.3],
    ],
    WHITE,
    [turn],
  );
}

/** Windbreak, open in the middle */
function drawWindbreak(site: MarketSite, roof: Roof): void {
  for (let i = 1; i < FIELDS; i++) {
    const share = i / FIELDS;
    const [x, y, z] = roof.beam(share);
    const isOpen = i > 15 && i < 19;
    if (i < 16 || i > 18) {
      const ground = roof.height(share);
      site.lumps.rod(
        'bohl',
        [
          [x, ground, z - 0.35],
          [x, ground + 1.2, z + 0.12],
        ],
        0.06,
        WHITE,
      );
      site.lumps.rod(
        'bohl',
        [
          [x, ground + 1.2, z + 0.12],
          [x, y, z],
        ],
        0.06,
        WHITE,
      );
      site.tools.addObstacle({ x, z: z - 0.1 }, 0.34);
    }
    if (!isOpen && i < FIELDS - 1 && i !== 15) drawPanel(site, roof, [share, (i + 1) / FIELDS]);
  }
}

/** Curved roof of the stop Bohl: arch, ribs, glass and a windbreak with a bench */
export function drawStopRoof(site: MarketSite): void {
  const white = createPlacedSurface(null, WHITE);
  const roof = roofCurves(site);
  drawTubes(site, roof);
  drawCover(site, roof, white);
  drawEnds(site, roof);
  drawWindbreak(site, roof);
}
