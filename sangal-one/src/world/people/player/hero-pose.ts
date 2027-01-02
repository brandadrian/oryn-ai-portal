import type { Object3D } from 'three';
import type { HeroSteps } from '../../../domain/people/hero-steps';
import type { PasserFigure } from '../passer';
import type { PasserLimbs } from '../passer-pose';

/** The shadow lies just above the ground, also while the figure jumps */
const SHADOW_HEIGHT = 0.052;

type Steps = Pick<HeroSteps, 'hop' | 'stride' | 'swing' | 'turn'>;

function poseJumping({ hip, knee, arm, s: side }: PasserLimbs): void {
  hip.rotation.x = -0.55 - 0.25 * side;
  knee.rotation.x = 0.95;
  arm.rotation.x = -0.7;
}

function poseWalking({ hip, knee, arm, s: side }: PasserLimbs, { swing, stride }: Steps): void {
  hip.rotation.x = swing * side * Math.sin(stride) - 0.1 * swing;
  knee.rotation.x = 1.25 * swing * Math.max(0, side * Math.cos(stride));
  arm.rotation.x = -0.8 * swing * side * Math.sin(stride);
}

/** Puts the figure of the player on its feet. `angle` is the direction of view. */
export function poseHero(
  { group, limbs }: PasserFigure,
  shadow: Object3D,
  steps: Steps,
  at: { x: number; y: number; z: number; angle: number },
): void {
  const { hop, stride, swing, turn } = steps;
  group.position.set(at.x, at.y + hop + 0.03 * swing * Math.abs(Math.cos(stride)), at.z);
  group.rotation.set(hop ? 0 : swing * 0.09, Math.PI - at.angle + turn, 0, 'YXZ');
  shadow.position.y = SHADOW_HEIGHT - hop / group.scale.y;
  for (const limb of limbs) {
    if (hop) poseJumping(limb);
    else poseWalking(limb, steps);
  }
}
