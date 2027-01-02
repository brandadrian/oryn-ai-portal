import { BodyCollector } from '../../../building-kit/body-collector';
import { addStoneFigure } from '../../../building-kit/stone-figure';
import type { PlaceOnGround } from '../../../../content/schemas/old-town-landmarks';
import type { EastSite } from '../east-tools';
import { sized } from './body-pose';

const WATER = 0xcfe0e4;
const BASIN_WATER = 0x4f6f74;

/** Gallusbrunnen: octagonal basin, column with four spouts, the saint with his staff. */
export function drawGallusFountain({ tools }: EastSite, { x, z, turn }: PlaceOnGround): void {
  const stone = 0x9a9284;
  const bodies = new BodyCollector(tools.bodies, [x, tools.groundAt(x, z), z], turn);
  bodies
    .add('octagon', 0x8b857a, [0, 0.08, 0], sized(7.2, 0.22, 7.2))
    .add('octagon', stone, [0, 0.55, 0], sized(5.3, 0.85, 5.3))
    .add('octagon', 0xa59d8f, [0, 1.02, 0], sized(5.6, 0.16, 5.6))
    .add('octagon', BASIN_WATER, [0, 1.105, 0], sized(4.7, 0.02, 4.7));
  // prettier-ignore
  bodies.lathe([[0.5, 1], [0.38, 1.3], [0.3, 2.5], [0.36, 2.9], [0.56, 3.1], [0.58, 3.3], [0.1, 3.32]], 8, stone);
  for (let i = 0; i < 4; i++) {
    const [sine, cosine] = [Math.sin((i * Math.PI) / 2), Math.cos((i * Math.PI) / 2)];
    bodies
      .limb([0.4 * sine, 2, 0.4 * cosine], [1.05 * sine, 1.95, 1.05 * cosine], 0.04, 0x5b5a50, 0.03)
      .limb([1.05 * sine, 1.95, 1.05 * cosine], [1.3 * sine, 1.1, 1.3 * cosine], 0.016, WATER, 0.022);
  }
  addStoneFigure(bodies, [0, 3.3, 0], {
    height: 2.3,
    color: 0xa89a80,
    hands: [
      [-0.2, 0.52, 0.14],
      [0.19, 0.6, 0.16],
    ],
  });
  bodies
    .limb([-0.46, 3.3, 0.34], [-0.46, 5.75, 0.3], 0.035, 0x8d8068, 0.03)
    .add('cube', 0x9c8e74, [0.36, 4.7, 0.38], sized(0.3, 0.36, 0.12));
  bodies.addTo(tools.scene, tools.kit.materials.painted);
  tools.addObstacle({ x, z }, 3);
}

/** Wiboradabrunnen: small red basin, square column, the saint with a book. */
export function drawWiboradaFountain({ tools }: EastSite, { x, z, turn }: PlaceOnGround): void {
  const stone = 0xa3695d;
  const bodies = new BodyCollector(tools.bodies, [x, tools.groundAt(x, z), z], turn);
  bodies
    .add('octagon', 0x9c978c, [0, 0.05, 0], sized(4, 0.16, 4))
    .add('octagon', stone, [0, 0.5, 0], sized(3.1, 0.85, 3.1))
    .add('octagon', 0xb07a6c, [0, 0.9, 0], sized(3.3, 0.14, 3.3))
    .add('octagon', BASIN_WATER, [0, 0.98, 0], sized(2.8, 0.02, 2.8));
  bodies
    .add('cube', stone, [0, 2.2, 0], sized(0.44, 2.6, 0.44))
    .add('cube', 0xb07a6c, [0, 3.5, 0], sized(0.66, 0.16, 0.66))
    .add('cube', stone, [0, 3.65, 0], sized(0.54, 0.16, 0.54));
  addStoneFigure(bodies, [0, 3.73, 0], {
    height: 1.75,
    color: stone,
    hands: [
      [-0.12, 0.6, 0.17],
      [0.14, 0.56, 0.17],
    ],
  });
  bodies.add('cube', 0xb98a7c, [0, 4.78, 0.33], sized(0.24, 0.32, 0.07));
  bodies.addTo(tools.scene, tools.kit.materials.painted);
  tools.addObstacle({ x, z }, 1.9);
}
