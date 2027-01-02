import { TorusGeometry, type BufferGeometry } from 'three';
import type { MarketSite } from './market-site';

const IRON = 0x4d5a5c;
const BOLLARD = 0xb3b0a6;

/** Lanterns with two bells */
export function drawBellLanterns(site: MarketSite): void {
  const half = new TorusGeometry(0.84, 0.045, 6, 18, Math.PI);
  const { cylinder } = site.bodies;
  const { ball, cone, cube } = site.tools.shapes;
  for (const [x, z, angle] of [
    [-71.8, -227.2, 0.5],
    [-60.6, -231.5, 0.1],
  ] as const) {
    const ground = site.tools.groundAt(x, z);
    const add = (
      body: BufferGeometry,
      [along, up]: [number, number],
      size: [number, number, number],
      color = IRON,
    ): void => {
      const at: [number, number, number] = [
        x + along * Math.cos(angle),
        ground + up,
        z - along * Math.sin(angle),
      ];
      site.lumps.add('bohl', body, [at, size], color, [angle]);
    };
    add(cylinder, [0, 0.35], [0.3, 0.7, 0.3]);
    add(cylinder, [0, 2.3], [0.13, 4.2, 0.13]);
    add(half, [0, 3.95], [1, 1, 1]);
    add(ball, [0, 4.95], [0.16, 0.3, 0.16]);
    for (const side of [-1, 1]) {
      add(cube, [side * 0.42, 3.95], [0.84, 0.06, 0.06]);
      add(cylinder, [side * 0.84, 3.85], [0.05, 0.3, 0.05]);
      add(cone, [side * 0.84, 3.62], [0.5, 0.26, 0.5]);
      add(cylinder, [side * 0.84, 3.42], [0.4, 0.2, 0.4], 0xfff1cf);
    }
    site.tools.addObstacle({ x, z }, 0.2);
  }
}

export function drawBollards(site: MarketSite): void {
  const { cylinder } = site.bodies;
  const { ball } = site.tools.shapes;
  for (const [x, z] of [
    [-74.6, -225.2],
    [-77.4, -221.8],
    [-69.6, -229.4],
    [-58.9, -228.9],
  ] as const) {
    const ground = site.tools.groundAt(x, z);
    site.lumps.add(
      'bohl',
      cylinder,
      [
        [x, ground + 0.4, z],
        [0.36, 0.84, 0.36],
      ],
      BOLLARD,
    );
    site.lumps.add(
      'bohl',
      ball,
      [
        [x, ground + 0.82, z],
        [0.36, 0.22, 0.36],
      ],
      BOLLARD,
    );
    site.tools.addObstacle({ x, z }, 0.2);
  }
}
