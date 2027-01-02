import type { Pose } from '../../domain/people/gait';

export interface Swinger {
  rotation: { x: number };
}

/** One leg pair and one arm of a passer-by; `s` is -1 for the left side and 1 for the right. */
export interface PasserLimbs {
  hip: Swinger;
  knee: Swinger;
  arm: Swinger;
  s: number;
}

const ARM_UP_WHEN_SCARED = -2.5;

/** Swings arms and legs to the walking cycle `step`. `swing` is 1 for walking and small for waiting. */
export function swingLimbs(
  limbs: readonly PasserLimbs[],
  step: number,
  swing: number,
  isVeryScared: boolean,
): void {
  const up = isVeryScared ? ARM_UP_WHEN_SCARED : 0;
  const sin = Math.sin(step);
  const cos = Math.cos(step);
  for (const { hip, knee, arm, s } of limbs) {
    hip.rotation.x = 0.42 * swing * s * sin - 0.09;
    knee.rotation.x = 0.51 * swing * Math.max(0, s * cos);
    arm.rotation.x = -0.34 * swing * s * sin - 0.12 + up;
  }
}

export function sitLimbs(limbs: readonly PasserLimbs[]): void {
  for (const { hip, knee, arm } of limbs) {
    hip.rotation.x = -1.5;
    knee.rotation.x = 1.5;
    arm.rotation.x = -0.45;
  }
}

/** Takes over the pose of the figure with a skeleton */
export function takePose(limbs: readonly PasserLimbs[], { left, right }: Pick<Pose, 'left' | 'right'>): void {
  for (const { hip, knee, arm, s } of limbs) {
    const angles = s > 0 ? right : left;
    hip.rotation.x = angles.hip;
    knee.rotation.x = angles.knee;
    arm.rotation.x = angles.shoulder;
  }
}

/** The right forearm comes forward to hold a glass. */
export function holdUp(limbs: readonly PasserLimbs[]): void {
  for (const { arm, s } of limbs) if (s > 0) arm.rotation.x = -0.6;
}
