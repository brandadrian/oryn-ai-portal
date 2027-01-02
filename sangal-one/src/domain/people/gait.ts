// How the joints of a near figure stand in every moment of walking (FR-089 point 10)

/** How far a leg swings to the front and to the back, in radians. */
const LEG_SWING = 0.42;
const KNEE_BEND = 0.95;
const ARM_SWING = 0.3;
const ARMS_UP = -2.5;
/** Rise and fall of the body with every step, in metres. */
const BOB = 0.022;
/** Share of the body height that the legs take. */
const LEG_SHARE = 0.51;

/** Angles about the axis through both shoulders. Negative swings a limb to the front. */
export interface LimbAngles {
  hip: number;
  knee: number;
  foot: number;
  shoulder: number;
  elbow: number;
}

export interface Pose {
  left: LimbAngles;
  right: LimbAngles;
  /** Turning of the shoulders against the hips */
  twist: number;
  headTurn: number;
  rise: number;
}

/**
 * Distance that one cycle of two steps covers. The foot on the ground moves back exactly as fast as the
 * body moves forward on average, so that it does not slide.
 */
export const strideLength = (bodyHeight: number): number => 4 * bodyHeight * LEG_SHARE * Math.sin(LEG_SWING);

function limbs(phase: number, walking: number): LimbAngles {
  const hip = -LEG_SWING * Math.sin(phase) * walking;
  // The knee bends while the leg comes forward and stays almost straight while it carries
  const knee = 0.04 + KNEE_BEND * Math.max(0, Math.cos(phase)) ** 2 * walking;
  return {
    hip,
    knee,
    foot: -(hip + knee) * 0.5,
    shoulder: ARM_SWING * Math.sin(phase) * walking,
    elbow: -0.22 - 0.18 * Math.max(0, -Math.sin(phase)) * walking,
  };
}

/**
 * `phase` counts the walked distance, one stride is a full turn. `walking` is 0 for standing and 1 for
 * walking, `seconds` only moves those who stand. `own` differs from person to person.
 */
export function poseAt(phase: number, walking: number, seconds: number, own: number): Pose {
  const standing = 1 - walking;
  const left = limbs(phase, walking);
  const right = limbs(phase + Math.PI, walking);
  // Nobody stands like a post: the weight rests on one leg and the head looks around a little
  const restsLeft = Math.sin(own * 12.9) > 0;
  (restsLeft ? right : left).knee += 0.12 * standing;
  (restsLeft ? right : left).hip -= 0.07 * standing;
  return {
    left,
    right,
    twist: 0.06 * Math.sin(phase) * walking,
    headTurn: 0.22 * Math.sin(seconds * 0.4 + own * 7) * standing,
    rise: BOB * (Math.abs(Math.cos(phase)) - 0.5) * walking,
  };
}

/** Both arms high, for somebody who is frightened. */
export function raiseArms(pose: Pose): Pose {
  pose.left.shoulder = pose.right.shoulder = ARMS_UP;
  return pose;
}

/** The right hand holds a glass in front of the body, above the table for somebody who sits. */
export function holdGlass(pose: Pose, sits = false): Pose {
  Object.assign(pose.right, sits ? { shoulder: -0.7, elbow: -1.2 } : { shoulder: -0.3, elbow: -1.1 });
  return pose;
}

/** On a bench: thighs level, lower legs down, hands near the lap. */
export function sitPose(seconds: number, own: number): Pose {
  const leg = (): LimbAngles => ({ hip: -1.5, knee: 1.5, foot: 0, shoulder: -0.25, elbow: -0.9 });
  return { left: leg(), right: leg(), twist: 0, headTurn: 0.4 * Math.sin(seconds * 0.4 + own * 7), rise: 0 };
}
