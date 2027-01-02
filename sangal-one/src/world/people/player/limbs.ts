import { Group } from 'three';
import type { PlayerLook } from './looks';
import type { FigureMaterials } from './materials';
import { PartCollector } from './part-collector';
import { widen, type FigureShapes, type Ring } from './shapes';

/** The joints of one side. `s` is -1 or 1, the former scripts read it under this name. */
export interface PlayerLimbs {
  hip: Group;
  knee: Group;
  arm: Group;
  s: number;
}

interface LimbKit {
  look: PlayerLook;
  shapes: FigureShapes;
  materials: FigureMaterials;
}

const THIGH: readonly Ring[] = [
  [-0.47, 0.072, 0.076, 0.08],
  [-0.36, 0.08, 0.086, 0.088],
  [-0.18, 0.097, 0.102, 0.104],
  [-0.05, 0.108, 0.112, 0.118],
  [0.02, 0.1, 0.1, 0.11],
];
const SHIN: readonly Ring[] = [
  [-0.418, 0.072, 0.075, 0.084],
  [-0.4, 0.073, 0.074, 0.084],
  [-0.2, 0.073, 0.072, 0.082],
  [-0.03, 0.075, 0.077, 0.08],
  [0.03, 0.07, 0.072, 0.076],
];
const SOLE: readonly Ring[] = [
  [-0.457, 0.052, 0.168, 0.086, 0],
  [-0.44, 0.055, 0.172, 0.09, 0],
];
const sleeveRings = (end: number): Ring[] => [
  [end, 0.062, 0.064, 0.066, -0.002],
  [end + 0.02, 0.061, 0.063, 0.064],
  [-0.14, 0.063, 0.066, 0.068],
  [-0.05, 0.064, 0.068, 0.07],
  [-0.01, 0.054, 0.06, 0.062],
];
const FOREARM: readonly Ring[] = [
  [-0.535, 0.03, 0.033, 0.03, 0.05],
  [-0.47, 0.037, 0.041, 0.039, 0.036],
  [-0.38, 0.046, 0.05, 0.049, 0.014],
  [-0.27, 0.05, 0.053, 0.054, 0],
  [-0.2, 0.048, 0.05, 0.052, 0],
];
const WATCH_STRAP: readonly Ring[] = [
  [-0.5, 0.037, 0.04, 0.038, 0.044],
  [-0.475, 0.039, 0.043, 0.041, 0.038],
];
const HAND = { y: -0.578, z: 0.058 };
const FINGERS = 4;

/** Leg and arm of one side with their joints. */
export function addLimbs(parent: Group, side: number, kit: LimbKit): PlayerLimbs {
  const hip = new Group();
  const knee = new Group();
  const arm = new Group();
  parent.add(hip, arm);
  hip.add(knee);
  hip.position.set(side * 0.1, 0.9, 0);
  knee.position.y = -0.42;
  arm.position.set(side * kit.look.shoulderWidth, 1.372, -0.005);
  addThigh(hip, kit);
  addShin(knee, side, kit);
  addArm(arm, side, kit);
  return { hip, knee, arm, s: side };
}

function addThigh(hip: Group, { look, shapes, materials }: LimbKit): void {
  const rings = look.stout ? widen(THIGH, ...look.stout.thigh) : THIGH;
  new PartCollector(materials.plain).add(shapes.loft(rings), look.pants, [0, 0, 0]).build(hip);
}

/** Lower leg and shoe. */
function addShin(knee: Group, side: number, { look, shapes, materials }: LimbKit): void {
  const { ball, cube, loft } = shapes;
  const parts = new PartCollector(materials.plain)
    .add(loft(look.stout ? widen(SHIN, ...look.stout.shin) : SHIN), look.pants, [0, 0, 0])
    .add(ball, look.shoe, [0, -0.405, 0.03], [0.108, 0.1, 0.18])
    .add(ball, look.shoe, [0, -0.418, 0.09], [0.104, 0.072, 0.16])
    .add(loft(SOLE), look.sole, [0, 0, 0]);
  if (look.shoeStripe !== undefined)
    parts.add(cube, look.shoeStripe, [side * 0.052, -0.405, 0.04], [0.006, 0.022, 0.07], {
      turn: [0, 0, 0.1],
    });
  parts.build(knee);
}

/** Slightly bent arm: sleeve, cuff, forearm, hand, and a watch on one side. */
function addArm(arm: Group, side: number, { look, shapes, materials }: LimbKit): void {
  const { ball, loft } = shapes;
  const { cuff, sleeveEnd, watch } = look;
  const material = materials[look.shirt];
  const sleeve = sleeveRings(sleeveEnd);
  const parts = new PartCollector(materials.plain)
    .add(ball, look.top, [-side * 0.014, -0.03, 0], [0.132, 0.13, 0.142], { material })
    .add(loft(look.stout ? widen(sleeve, ...look.stout.sleeve) : sleeve), look.top, [0, 0, 0], undefined, {
      material,
    });
  const cuffRings: Ring[] = [
    [sleeveEnd - cuff.below, ...cuff.girth],
    [sleeveEnd + cuff.above, ...cuff.girth],
  ];
  parts.add(loft(cuffRings, false), cuff.color, [0, 0, 0]);
  parts.add(loft(FOREARM), look.face.skin, [0, 0, 0]);
  addHand(parts, side, look.face.skin, shapes);
  if (side > 0)
    parts
      .add(loft(WATCH_STRAP, false), watch.strap, [0, 0, 0], undefined, {
        material: materials[watch.material],
      })
      .add(ball, watch.face, [0.039, -0.487, 0.042], [0.012, 0.034, 0.034]);
  parts.build(arm);
}

function addHand(parts: PartCollector, side: number, skin: number, { ball, rod }: FigureShapes): void {
  const { y, z } = HAND;
  const finger = rod(0.0105, 0.0095, 0.05);
  parts.add(ball, skin, [0, y, z], [0.064, 0.092, 0.07], { turn: [0.15, 0, 0] });
  for (let i = 0; i < FINGERS; i++)
    parts
      .add(finger, skin, [side * -0.006, y - 0.052, z + 0.024 - i * 0.0175], undefined, {
        turn: [0.35, 0, 0],
      })
      .add(ball, skin, [side * -0.008, y - 0.076, z + 0.016 - i * 0.0175], [0.02, 0.022, 0.02]);
  parts.add(rod(0.012, 0.0105, 0.05), skin, [side * -0.02, y - 0.014, z + 0.038], undefined, {
    turn: [-0.55, 0, 0],
  });
}
