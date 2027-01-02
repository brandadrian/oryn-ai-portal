import { PlaneGeometry, type BufferGeometry } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { Size } from '../../../building-kit/shape-builder';
import { createSurface } from '../../../rendering/materials';
import { addMesh } from '../../../rendering/meshes';
import { createLetters, type MarketSite } from './market-site';
import { createCoat } from './vadian-body';

const SPOT = { x: -65, z: -138.1, turn: 0.446 };
const GRANITE = 0x8f7668;
const LIGHT_GRANITE = 0x9a8c7e;
const BRONZE = 0x527a68;
const DARK_BRONZE = 0x3b5a4d;
/** Steps and cornices of the plinth: top width, height of the middle, width, thickness and colour */
const PLINTH = [
  [0.94, 0.3, 4.3, 0.62, GRANITE],
  [1, 0.86, 2.95, 0.5, GRANITE],
  [0.74, 1.36, 2.9, 0.5, GRANITE],
  [1, 1.66, 2.2, 0.12, LIGHT_GRANITE],
  [0.93, 2.6, 2.05, 1.8, GRANITE],
  [1, 3.56, 2.15, 0.14, LIGHT_GRANITE],
  [1, 3.74, 2.5, 0.22, GRANITE],
  [0.78, 4.05, 2.3, 0.42, LIGHT_GRANITE],
  [1, 4.33, 1.75, 0.16, DARK_BRONZE],
] as const;

interface Monument {
  site: MarketSite;
  ground: number;
  /** Metres to the right, up from the ground and to the front */
  at: (along: number, up: number, out: number) => Position;
  lump: (body: BufferGeometry, place: Position, size: Size, color: number, turn?: [number?, number?]) => void;
  limb: (from: Position, to: Position, radius: number, color?: number) => void;
}

function createMonument(site: MarketSite): Monument {
  const { x, z, turn } = SPOT;
  const ground = site.tools.groundAt(x, z) - 0.05;
  const at = (along: number, up: number, out: number): Position => [
    x + along * Math.cos(turn) + out * Math.sin(turn),
    ground + up,
    z - along * Math.sin(turn) + out * Math.cos(turn),
  ];
  return {
    site,
    ground,
    at,
    lump: (body, [along, up, out], size, color, lean = []) => {
      const [tilt, nod] = lean;
      site.lumps.add('vadian', body, [at(along, up, out), size], color, [turn, tilt, nod]);
    },
    limb: (from, to, radius, color = BRONZE) => {
      site.lumps.rod('vadian', [at(...from), at(...to)], radius, color, site.bodies.cylinder);
    },
  };
}

function drawPlinth({ site, lump, at }: Monument): void {
  for (const [top, up, width, thickness, color] of PLINTH)
    lump(site.bodies.stump(top), [0, up, 0], [width, thickness, width], color);
  const plate = addMesh(
    site.scene,
    new PlaneGeometry(1.6, 0.75),
    createLetters('VADIAN 1484–1551', '#d9b25a', 'bold 58px Georgia'),
    at(0, 2.95, 1.03),
  );
  plate.rotation.order = 'YXZ';
  plate.rotation.y = SPOT.turn;
  plate.rotation.x = -0.04;
  plate.castShadow = false;
}

function drawArms({ site, lump, limb }: Monument): void {
  const { ball, cube } = site.tools.shapes;
  limb([-0.58, 6.6, 0.05], [-0.98, 6.3, 0.38], 0.15);
  limb([-0.95, 6.32, 0.36], [-1.35, 6.42, 0.72], 0.11);
  lump(ball, [-1.42, 6.45, 0.78], [0.2, 0.12, 0.26], BRONZE);
  limb([0.58, 6.6, 0.02], [0.74, 6.02, 0.1], 0.16);
  limb([0.74, 6, 0.1], [0.6, 5.72, 0.45], 0.11);
  lump(cube, [0.7, 5.66, 0.5], [0.16, 0.46, 0.36], DARK_BRONZE, [0.25]);
}

/** Coat with folds, doublet, sleeves, cap and book */
function drawFigure(monument: Monument): void {
  const { site, ground, lump, limb } = monument;
  const { ball, cone } = site.tools.shapes;
  const coat = addMesh(site.scene, createCoat(), createSurface(null, BRONZE), [SPOT.x, ground + 4.4, SPOT.z]);
  coat.rotation.y = SPOT.turn;
  coat.material.roughness = 0.6;
  for (const side of [-1, 1]) {
    limb([side * 0.2, 4.4, 0.12], [side * 0.2, 5.05, 0.05], 0.11, DARK_BRONZE);
    lump(ball, [side * 0.2, 4.47, 0.24], [0.22, 0.16, 0.46], DARK_BRONZE);
    lump(ball, [side * 0.5, 6.65, 0], [0.5, 0.6, 0.55], BRONZE);
  }
  lump(ball, [0, 5.75, -0.2], [1.25, 2.3, 0.6], DARK_BRONZE);
  drawArms(monument);
  lump(ball, [0, 7.3, 0.04], [0.34, 0.44, 0.36], BRONZE);
  lump(cone, [0, 7.05, 0.17], [0.26, 0.36, 0.2], DARK_BRONZE, [Math.PI]);
  lump(site.bodies.cylinder, [0, 7.5, 0.02], [0.86, 0.07, 0.86], DARK_BRONZE, [0.05]);
  lump(ball, [0, 7.55, 0], [0.56, 0.26, 0.56], DARK_BRONZE);
}

/** Monument of Vadian, looking south */
export function drawVadian(site: MarketSite): void {
  const monument = createMonument(site);
  drawPlinth(monument);
  drawFigure(monument);
  for (const along of [-1.1, 1.1])
    for (const out of [-1.1, 1.1]) {
      const [x, , z] = monument.at(along, 0, out);
      site.tools.addObstacle({ x, z }, 1.05);
    }
  site.tools.addObstacle({ x: SPOT.x, z: SPOT.z }, 1.7);
}
