import { CylinderGeometry, SphereGeometry, type BufferGeometry } from 'three';
import type { PartList } from './figure-kit';

// Bratwurst stand: market cart with grill, front side towards +z, seller behind it
export interface StandShapes {
  cube: BufferGeometry;
  rod: BufferGeometry;
  ball: BufferGeometry;
}

/** The two round shapes of the stand; the cube is the shared one of the game. */
export function createStandShapes(cube: BufferGeometry): StandShapes {
  return { cube, rod: new CylinderGeometry(0.5, 0.5, 1, 12), ball: new SphereGeometry(0.5, 14, 10) };
}

export const ROOF_STRIPES = 9;
export function buildBratwurstStand(model: PartList, shapes: StandShapes): void {
  const { cube, rod: standRod } = shapes;
  model.add(cube, 0xb3202a, 0, 0.55, 0, 2.4, 0.9, 0.9);
  model.add(cube, 0xffffff, 0, 0.85, 0.46, 2.4, 0.16, 0.02);

  const wheelX = [-0.8, 0.8];
  const wheelZ = [0.46, -0.46];
  for (const wheelAt of wheelX) {
    for (const wheelBehind of wheelZ) {
      model.add(standRod, 0x2a2a2c, wheelAt, 0.18, wheelBehind, 0.36, 0.08, 0.36, Math.PI / 2, 0, 0);
    }
  }

  model.add(cube, 0xffffff, 0, 1.03, 0, 2.6, 0.05, 1.1);

  const postX = [-1.2, 1.2];
  const postZ = [-0.48, 0.48];
  for (const postAt of postX) {
    for (const postBehind of postZ) {
      model.add(standRod, 0xd8d8d8, postAt, 1.65, postBehind, 0.045, 1.2, 0.045);
    }
  }

  for (let i = 0; i < ROOF_STRIPES; i++) {
    const stripeX = -1.24 + i * 0.31;
    const roofColour = i % 2 === 0 ? 0xb3202a : 0xf4f0e6;
    model.add(cube, roofColour, stripeX, 2.34, 0, 0.31, 0.04, 1.7, 0.14, 0, 0);
    model.add(cube, roofColour, stripeX, 2.13, 0.86, 0.31, 0.2, 0.02);
  }

  addGrill(model, shapes);
}

function addGrill(model: PartList, shapes: StandShapes): void {
  const { cube, rod: standRod, ball: standBall } = shapes;
  model.add(cube, 0x55585b, -0.6, 1.12, 0, 1.0, 0.14, 0.7);
  model.add(cube, 0x1c1c1e, -0.6, 1.2, 0, 0.94, 0.02, 0.64);

  const sausageColours = [0xc98a52, 0xb06f3c, 0xd9a268];
  const colX = [-0.22, 0.22];
  const rowZ = [-0.21, -0.07, 0.07, 0.21];
  let sausageIndex = 0;
  for (const rowAt of rowZ) {
    for (const columnAt of colX) {
      const sausageColour = sausageColours[sausageIndex % 3] ?? 0;
      const turn = ((sausageIndex % 3) - 1) * 0.12;
      model.add(
        standRod,
        sausageColour,
        -0.6 + columnAt,
        1.23,
        rowAt,
        0.034,
        0.17,
        0.034,
        0,
        turn,
        Math.PI / 2,
      );
      sausageIndex++;
    }
  }

  model.add(cube, 0xa9774a, 0.25, 1.07, 0, 0.42, 0.02, 0.3);
  const rollX = [-0.13, -0.065, 0, 0.065, 0.13];
  const rollZ = [-0.06, 0.06, -0.06, 0.06, 0];
  rollX.forEach((rollAt, i) => {
    model.add(standBall, 0xc98b45, 0.25 + rollAt, 1.12, rollZ[i] ?? 0, 0.11, 0.07, 0.09);
  });

  model.add(standRod, 0xf2c200, 0.72, 1.14, 0.3, 0.07, 0.17, 0.07);
  model.add(standRod, 0xf2c200, 0.72, 1.255, 0.3, 0.022, 0.06, 0.022);
  model.add(cube, 0xffffff, 0.84, 1.08, 0.3, 0.12, 0.05, 0.12);

  model.add(cube, 0x23312a, 0.85, 0.45, 0.6, 0.5, 0.7, 0.03, -0.12, 0, 0);
  model.add(cube, 0x8a6238, 0.85, 0.45 + 0.35 * 0.993, 0.6 - 0.35 * 0.12, 0.54, 0.04, 0.035, -0.12, 0, 0);
  model.add(cube, 0x8a6238, 0.85, 0.45 - 0.35 * 0.993, 0.6 + 0.35 * 0.12, 0.54, 0.04, 0.035, -0.12, 0, 0);
  model.add(cube, 0x8a6238, 0.85 - 0.27, 0.45, 0.6, 0.04, 0.74, 0.035, -0.12, 0, 0);
  model.add(cube, 0x8a6238, 0.85 + 0.27, 0.45, 0.6, 0.04, 0.74, 0.035, -0.12, 0, 0);
}
