import type { MeshStandardMaterial } from 'three';
import type { Position } from '../../../../shared/geometry';
import { createLiveBoard } from '../../../transit/live-board';
import type { MarketSite } from './market-site';

const SIGNS = [
  [4.6, -209.3, Math.PI / 2],
  [-43.5, -208.2, Math.PI / 2],
  [-19, -208.9, Math.PI / 2],
  [-45.4, -221.6, -Math.PI / 2],
  [-2, -223.6, -Math.PI / 2],
] as const;
const MACHINES = [
  [-40.6, -205.4],
  [-2.6, -206.6],
] as const;
const BINS = [
  [6.6, -208.6],
  [-46, -206.5],
  [-48.5, -221.4],
  [12.8, -224.6],
  [-62.7, -225.4],
  [-83.5, -219],
  [-71, -124.1],
  [-61, -142.5],
] as const;

function drawSignPost(
  site: MarketSite,
  board: MeshStandardMaterial,
  [x, z, angle]: readonly [number, number, number],
): void {
  const y = site.tools.groundAt(x, z);
  const { cube } = site.tools.shapes;
  site.lumps.add(
    'bohl',
    site.bodies.cylinder,
    [
      [x, y + 2, z],
      [0.16, 4, 0.16],
    ],
    0x4b5156,
  );
  site.lumps.add(
    'bohl',
    cube,
    [
      [x + 0.75 * Math.cos(angle), y + 3.25, z - 0.75 * Math.sin(angle)],
      [1.6, 1.24, 0.14],
    ],
    0x22283a,
    [angle],
  );
  for (const side of [1, -1]) {
    const at = (along: number, up: number): Position => [
      x + (0.75 + along * side) * Math.cos(angle) + 0.085 * side * Math.sin(angle),
      y + 3.25 + up,
      z - (0.75 + along * side) * Math.sin(angle) + 0.085 * side * Math.cos(angle),
    ];
    site.batch.quad(board, [at(-0.77, -0.58), at(0.77, -0.58), at(0.77, 0.58), at(-0.77, 0.58)], 1, 1);
  }
  site.tools.addObstacle({ x, z }, 0.18);
}

function drawMachines(site: MarketSite): void {
  const { cube } = site.tools.shapes;
  for (const [x, z] of MACHINES) {
    const y = site.tools.groundAt(x, z);
    site.lumps.add(
      'bohl',
      cube,
      [
        [x, y + 1, z],
        [0.9, 1.9, 0.7],
      ],
      0xb3202c,
      [0.05],
    );
    site.lumps.add(
      'bohl',
      cube,
      [
        [x, y + 1.35, z - 0.37],
        [0.6, 0.6, 0.04],
      ],
      0x23303a,
      [0.05],
    );
    site.lumps.add(
      'bohl',
      cube,
      [
        [x + 1.5, y + 1.25, z],
        [1.25, 2.1, 0.16],
      ],
      0x3a4044,
      [1.3],
    );
    site.lumps.add(
      'bohl',
      cube,
      [
        [x + 1.5, y + 1.3, z],
        [1.05, 1.8, 0.2],
      ],
      0xdfe3da,
      [1.3],
    );
    site.tools.addObstacle({ x, z }, 0.55);
    site.tools.addObstacle({ x: x + 1.5, z }, 0.35);
  }
}

/** Displays, ticket machines and litter bins at the stop */
export function drawStopThings(site: MarketSite): void {
  const board = createLiveBoard('Marktplatz Bohl', { bus: 'Marktplatz Bohl', train: 'Marktplatz' }).material;
  for (const sign of SIGNS) drawSignPost(site, board, sign);
  drawMachines(site);
  const { cylinder } = site.bodies;
  for (const [x, z] of BINS) {
    const y = site.tools.groundAt(x, z);
    site.lumps.add(
      'bohl',
      cylinder,
      [
        [x, y + 0.5, z],
        [0.44, 1, 0.44],
      ],
      0xa9aeb0,
    );
    site.lumps.add(
      'bohl',
      cylinder,
      [
        [x, y + 1.02, z],
        [0.48, 0.06, 0.48],
      ],
      0x6d7375,
    );
    site.tools.addObstacle({ x, z }, 0.26);
  }
}
