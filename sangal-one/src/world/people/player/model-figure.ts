// The figure of the player as a loaded model. It follows the joints of the simple figure, which stay in the
// group unseen, so that walking, punching, kicking and greeting move both the same way (FR-125)
import { Group, Mesh, Quaternion, Vector3, type Object3D } from 'three';
import { follow, moveAlong, restingJoint, type Joint } from '../model-person';
import { IdlePose, type Idling } from './idle-pose';
import type { PlayerLimbs } from './limbs';
import { SKULL_EYES } from './player-figure';

/** The slightly bent elbow of the simple figure. */
const ELBOW = -0.2;
/** Where the shoulder of the simple figure rests, a punch moves it forward from here. */
const ARM_REST_Z = -0.005;
const SIDEWAYS = new Vector3(1, 0, 0);
const TO_THE_FRONT = new Vector3(0, 0, 1);
/** Below this turn a joint of the simple figure counts as resting. */
const STILL = 0.02;
/** The face of the model is a little fuller than the simple head, without this the toothpick sinks in. */
const FORWARD = 0.006;

export interface Eyes {
  x: number;
  y: number;
  z: number;
}

/** The joints of the simple figure that the model copies. */
export interface FollowedFigure {
  limbs: readonly PlayerLimbs[];
  head: Object3D;
}

interface Side {
  limbs: PlayerLimbs;
  thigh: Joint;
  calf: Joint;
  foot: Joint;
  arm: Joint;
  forearm: Joint;
  /** Place of the upper arm when it rests */
  shoulder: Vector3;
  reach: Reach;
}

/** The resting arm of the model, seen from the whole figure. */
interface Reach {
  shoulder: Vector3;
  upper: Vector3;
  lower: Vector3;
}

/** Length of the arm of the simple figure, which is stretched to hold a handlebar. */
const SIMPLE_ARM_M = 0.6;
/** From the wrist to the palm, as a share of the lower arm. */
const PALM = 1.3;
const DOWN = new Vector3(0, -1, 0);

const rotation = new Quaternion();

const unit = (vector: Vector3): Vector3 => vector.clone().normalize();

function reachOf(model: Object3D, side: string): Reach {
  model.updateMatrixWorld(true);
  const placeOf = (name: string): Vector3 =>
    model.getObjectByName(name)?.getWorldPosition(new Vector3()) ?? new Vector3();
  const [shoulder, elbow, wrist] = [`upperarm_${side}`, `lowerarm_${side}`, `hand_${side}`].map(placeOf);
  if (!shoulder || !elbow || !wrist) throw new Error('The model has no arm');
  return { shoulder, upper: elbow.clone().sub(shoulder), lower: wrist.sub(elbow).multiplyScalar(PALM) };
}

/** Puts the hand where the stretched arm of the simple figure ends. The elbow points down. */
function hold({ limbs, arm, forearm, reach }: Side): void {
  const end = new Vector3(0, -SIMPLE_ARM_M * limbs.arm.scale.y, 0)
    .applyEuler(limbs.arm.rotation)
    .add(limbs.arm.position);
  const way = end.clone().sub(reach.shoulder);
  const [upper, lower] = [reach.upper.length(), reach.lower.length()];
  const distance = Math.min(way.length(), (upper + lower) * 0.999);
  way.normalize();
  const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const aside = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  const bow = unit(DOWN.clone().addScaledVector(way, -DOWN.dot(way))).multiplyScalar(aside);
  const toElbow = bow.addScaledVector(way, along);
  const toHand = way.multiplyScalar(distance).sub(toElbow);
  const turned = new Quaternion().setFromUnitVectors(unit(reach.upper), unit(toElbow));
  follow(arm, turned);
  rotation.setFromUnitVectors(unit(reach.lower), unit(toHand)).premultiply(turned.invert());
  follow(forearm, rotation);
}

const bendSideways = (joint: Joint, angle: number): void => {
  follow(joint, rotation.setFromAxisAngle(SIDEWAYS, angle));
};

const isStill = ({ limbs: { hip, knee, arm } }: Side): boolean =>
  arm.scale.y === 1 &&
  Math.abs(arm.position.z - ARM_REST_Z) < STILL &&
  [hip, knee, arm].every(({ rotation: { x, z } }) => Math.abs(x) < STILL && Math.abs(z) < STILL);

/** Puts hair, glasses and the like on the head of the model. Call before the model stands anywhere. */
function wear(model: Object3D, features: Group, eyes: Eyes): void {
  const size = eyes.x / SKULL_EYES.x;
  features.scale.setScalar(size);
  features.position.set(0, eyes.y - SKULL_EYES.y * size, eyes.z - SKULL_EYES.z * size + FORWARD);
  model.add(features);
  model.updateMatrixWorld(true);
  model.getObjectByName('head')?.attach(features);
}

/** Name of the place in the left palm of the model where a held thing hangs */
export const LEFT_PALM = 'left-palm';

/** While the arm hangs down, the axes in the palm are those of the whole figure. Call before the model stands anywhere. */
function addPalm(model: Object3D, { shoulder, upper, lower }: Reach): void {
  const palm = new Group();
  palm.name = LEFT_PALM;
  palm.position.copy(shoulder).add(upper).add(lower);
  model.add(palm);
  model.updateMatrixWorld(true);
  model.getObjectByName('hand_l')?.attach(palm);
}

export function createModelFigure(
  model: Object3D,
  figure: FollowedFigure,
  features: Group,
  eyes: Eyes,
  idling?: Idling,
): Object3D {
  const head = restingJoint(model, 'head');
  const sides = figure.limbs.map((limbs): Side => {
    // s is 1 on the side of positive x, which is the left one of the model
    const side = limbs.s > 0 ? 'l' : 'r';
    const arm = restingJoint(model, `upperarm_${side}`);
    return {
      limbs,
      thigh: restingJoint(model, `thigh_${side}`),
      calf: restingJoint(model, `calf_${side}`),
      foot: restingJoint(model, `foot_${side}`),
      arm,
      forearm: restingJoint(model, `lowerarm_${side}`),
      shoulder: arm.bone.position.clone(),
      reach: reachOf(model, side),
    };
  });
  const idle = idling && new IdlePose(model, idling);
  wear(model, features, eyes);
  const left = sides.find(({ limbs }) => limbs.s > 0);
  if (left) addPalm(model, left.reach);
  model.traverse((object) => {
    // The crowd batch leaves pieces with this mark alone
    object.userData.own = true;
    // Its bounds are only measured once, in whatever place and pose the figure has then
    object.frustumCulled = false;
    if (object instanceof Mesh) object.castShadow = object.receiveShadow = true;
  });

  const pose = (): void => {
    follow(head, rotation.setFromEuler(figure.head.rotation));
    for (const side of sides) {
      const { limbs, thigh, calf, foot, arm, forearm, shoulder } = side;
      const hip = limbs.hip.rotation.x;
      const knee = limbs.knee.rotation.x;
      follow(thigh, rotation.setFromEuler(limbs.hip.rotation));
      bendSideways(calf, knee);
      bendSideways(foot, -(hip + knee) * 0.5);
      if (limbs.arm.scale.y === 1) {
        follow(arm, rotation.setFromEuler(limbs.arm.rotation));
        bendSideways(forearm, ELBOW);
      } else hold(side);
      // A punch pushes the whole arm forward
      arm.bone.position.copy(shoulder);
      moveAlong(arm, TO_THE_FRONT, limbs.arm.position.z - ARM_REST_Z);
    }
    idle?.apply(sides.every(isStill));
  };

  // Posed just before it is drawn, whoever moved the joints before
  const holder = new Group();
  holder.add(model);
  const update = holder.updateMatrixWorld.bind(holder);
  holder.updateMatrixWorld = (force) => {
    pose();
    update(force);
  };
  return holder;
}
