import type { Object3D } from 'three';
import type { PlayerLook } from './looks';
import type { FigureMaterials } from './materials';
import { PartCollector } from './part-collector';
import type { FigureShapes, Ring } from './shapes';

const BUCKLE = 0xcfb16a;
const BUTTON = 0xf3eee2;
const BUTTONS = 3;
const POCKET = 0x3a689f;

/** A cut through the trunk, wider and deeper where the belly is. */
function bellyRing(belly: number, [y, halfWidth, front, back]: Ring): Ring {
  return [
    y,
    halfWidth * (1 + 0.3 * belly * Math.exp(-(((y - 1) / 0.24) ** 2))),
    front + belly * 0.155 * Math.exp(-(((y - 1.02) / 0.17) ** 2)),
    back + 0.02 * belly,
  ];
}

const TRUNK: readonly Ring[] = [
  [0.882, 0.186, 0.128, 0.13],
  [0.93, 0.198, 0.138, 0.128],
  [1.02, 0.2, 0.145, 0.122],
  [1.12, 0.198, 0.142, 0.124],
  [1.22, 0.204, 0.14, 0.13],
  [1.28, 0.208, 0.134, 0.132],
];
const SHOULDERS: readonly Ring[] = [
  [1.33, 0.208, 0.122, 0.124],
  [1.37, 0.19, 0.106, 0.112],
  [1.4, 0.155, 0.09, 0.1],
  [1.43, 0.1, 0.074, 0.085],
  [1.45, 0.07, 0.062, 0.07],
];

/** Trunk with shirt, seat of the trousers, belt, collar and buttons. */
export function addTorso(
  parent: Object3D,
  look: PlayerLook,
  shapes: FigureShapes,
  materials: FigureMaterials,
): void {
  const { belly } = look;
  const { cube, loft } = shapes;
  const parts = new PartCollector(materials.plain);
  const trunk = [...TRUNK.map((ring) => bellyRing(belly, ring)), ...SHOULDERS];
  parts.add(loft(trunk), look.top, [0, 0, 0], undefined, { material: materials[look.shirt] });
  const seat = loft([
    [0.79, 0.15, 0.11, 0.12],
    [0.84, 0.19 * (1 + 0.14 * belly), 0.125 + 0.04 * belly, 0.142],
    [0.885, 0.196 * (1 + 0.27 * belly), 0.134 + 0.1 * belly, 0.142],
  ]);
  parts.add(seat, look.pants, [0, 0, 0]);
  const beltRings: Ring[] = [
    [0.868, 0.199 * (1 + 0.25 * belly), 0.138 + 0.092 * belly, 0.146],
    [0.904, 0.201 * (1 + 0.29 * belly), 0.141 + 0.112 * belly, 0.146],
  ];
  parts
    .add(loft(beltRings, false), look.belt, [0, 0, 0])
    .add(cube, BUCKLE, [0, 0.886, 0.142 + 0.102 * belly], [0.042, 0.032, 0.012], {
      material: materials.shiny,
    });
  addShirtDetails(parts, look, shapes);
  parts.build(parent);
}

function addShirtDetails(parts: PartCollector, look: PlayerLook, { cube, ball }: FigureShapes): void {
  for (const side of [-1, 1])
    parts.add(cube, look.collar, [side * 0.045, 1.436, 0.082], [0.078, 0.012, 0.05], {
      turn: [0.75, side * 0.5, side * -0.35],
    });
  parts.add(cube, look.placket.color, [0, 1.3, look.placket.z], [0.034, 0.17, 0.01], { turn: [-0.1, 0, 0] });
  for (let i = 0; i < BUTTONS; i++)
    parts.add(ball, BUTTON, [0, 1.245 + i * 0.052, 0.155 - i * 0.005], [0.011, 0.011, 0.006]);
  if (look.hasChestPocket)
    parts.add(cube, POCKET, [0.095, 1.23, 0.139], [0.07, 0.075, 0.012], { turn: [-0.06, 0.35, 0] });
}
