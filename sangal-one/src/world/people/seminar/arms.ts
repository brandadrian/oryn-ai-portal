import { CylinderGeometry, Group } from 'three';
import type { SeminarLook } from './looks';
import type { ArmPose } from './moves';
import { shiny, silk, type ModelKit, type ModelParts } from './model-kit';
import { clothOf } from './torso';

/** An arm with its elbow. `side` 1 is on the right as the viewer sees it. */
export interface SeminarArm {
  arm: Group;
  fore: Group;
  side: number;
}

const GOLD = 0xe0b24c;
const CUFF = 0xf4f1ea;
const PAPER_CUP = 0xf6f4ee;
const QUARTER = Math.PI / 2;

/** What the hand on the right holds or wears. */
function addWatch(parts: ModelParts, thickness: number): void {
  const at = (x: number) => x * thickness;
  parts.loft(shiny(GOLD), [
    [-0.25, at(0.043), at(0.045)],
    [-0.228, at(0.043), at(0.045)],
  ]);
  parts.rod(shiny(GOLD), [at(0.046), -0.239, 0], [0.075, 0.03, 0.075], [0, 0, QUARTER]);
  parts.rod(0xf6f2e4, [at(0.056), -0.239, 0], [0.058, 0.02, 0.058], [0, 0, QUARTER]);
  parts.cube(0x1c1a18, [at(0.067), -0.234, 0], [0.003, 0.022, 0.005]);
  parts.cube(0x1c1a18, [at(0.067), -0.239, 0.008], [0.003, 0.005, 0.016]);
}

function addCup(parts: ModelParts): void {
  const upright = [QUARTER, 0, 0] as const;
  const foot = new CylinderGeometry(0.5, 0.38, 1, 14);
  const cup = new CylinderGeometry(0.5, 0.44, 1, 14);
  parts.add(foot, PAPER_CUP, [-0.05, -0.32, 0.01], [0.078, 0.05, 0.078], upright);
  parts.add(cup, PAPER_CUP, [-0.05, -0.32, 0.06], [0.085, 0.1, 0.085], upright);
  parts.rod(0x6b4630, [-0.05, -0.32, 0.055], [0.086, 0.05, 0.086], upright);
  parts.rod(0x2a2422, [-0.05, -0.32, 0.115], [0.09, 0.016, 0.09], upright);
}

function addBriefcase(parts: ModelParts): void {
  parts.cube(silk(0x4a2c1c), [0, -0.53, 0.01], [0.13, 0.32, 0.46]);
  parts.cube(0x3a2114, [0, -0.43, 0.01], [0.136, 0.012, 0.465]);
  parts.rod(0x2c1a10, [0, -0.35, 0.01], [0.02, 0.14, 0.02], [QUARTER, 0, 0]);
  for (const lock of [0.13, -0.11]) parts.cube(shiny(GOLD), [-0.068, -0.43, lock], [0.01, 0.03, 0.035]);
}

function addBelongings(parts: ModelParts, look: SeminarLook, side: number, thickness: number): void {
  if (side === 1) {
    if (look.hasWatch) addWatch(parts, thickness);
    if (look.hasCup) addCup(parts);
    return;
  }
  if (look.hasPhone) parts.cube(shiny(0x15181b), [0.02, -0.33, 0.012], [0.016, 0.15, 0.075]);
  if (look.hasBriefcase) addBriefcase(parts);
  if (look.hasLaptop) parts.cube(shiny(0xc9cdd0), [0.03, -0.3, 0.06], [0.018, 0.24, 0.33]);
}

/** Forearm with its sleeve; below a vest the sleeves are rolled up. */
function addForearm(parts: ModelParts, look: SeminarLook, side: number, thickness: number): void {
  const at = (half: number) => half * thickness;
  const rolledUp = look.vest ? 0.1 : 0.02;
  parts.loft(clothOf(look, look.vest?.shirt ?? look.top), [
    [-0.245 + rolledUp, at(0.04), at(0.042)],
    [-0.12, at(0.046), at(0.048)],
    [0.01, at(0.05), at(0.052)],
  ]);
  if (look.vest)
    parts.loft(look.skin, [
      [-0.25, 0.03, 0.032],
      [-0.12, 0.039, 0.041],
    ]);
  if (look.suit)
    parts.loft(CUFF, [
      [-0.262, at(0.038), at(0.04)],
      [-0.244, at(0.04), at(0.043)],
    ]);
  parts.ball(look.skin, [0, -0.295, 0.004], [0.06, 0.095, 0.072]);
  for (let i = 0; i < 4; i++) parts.ball(look.skin, [0, -0.345, 0.03 - i * 0.019], [0.02, 0.062, 0.019]);
  parts.ball(look.skin, [-side * 0.028, -0.3, 0.034], [0.02, 0.058, 0.022], [0.5, 0, 0]);
}

export function createArm(kit: ModelKit, look: SeminarLook, side: number): SeminarArm {
  const { belly = 0, width = 1 } = look;
  const arm = new Group();
  const fore = new Group();
  arm.position.set(side * (0.205 + belly * 0.05) * width, 1.375, 0);
  fore.position.y = -0.275;
  arm.add(fore);
  const thickness = 1 + belly * 0.35;
  const at = (half: number) => half * thickness;
  kit
    .parts()
    .loft(clothOf(look, look.vest?.shirt ?? look.top), [
      [-0.29, at(0.05), at(0.052)],
      [-0.15, at(0.056), at(0.06)],
      [-0.04, at(0.063), at(0.068)],
      [0.02, at(0.05), at(0.055)],
    ])
    .addTo(arm);
  const parts = kit.parts();
  addForearm(parts, look, side, thickness);
  addBelongings(parts, look, side, thickness);
  parts.addTo(fore);
  return { arm, fore, side };
}

/** Moves an arm towards a pose, `share` 1 goes all the way. */
export function moveArm({ arm, fore, side }: SeminarArm, pose: ArmPose, share: number): void {
  const [raise, spread, twist = 0, bend = 0, aside = 0] = pose;
  const towards = (from: number, goal: number) => from + (goal - from) * share;
  arm.rotation.set(
    towards(arm.rotation.x, raise),
    towards(arm.rotation.y, twist * side),
    towards(arm.rotation.z, spread * side),
    'YXZ',
  );
  fore.rotation.set(towards(fore.rotation.x, bend), 0, towards(fore.rotation.z, aside * side));
}
