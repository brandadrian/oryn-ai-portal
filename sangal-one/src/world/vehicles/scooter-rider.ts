// The player standing on the deck of the rental scooter: steering, turning wheels, lean, nod, legs and arms.
import * as THREE from 'three';
import type { ScootersContent } from '../../content/schemas/scooters';
import type { RiddenScooter } from './scooter-drawing';

const FULL_LEAN_MPS = 5;
const LEAN_RAD = 0.2;
const RIDER_EXTRA_LEAN = 0.35;
const STEERING_RAD = 0.42;
const STEERING_LESS_AT_SPEED_RAD = 0.24;
const ARM_LENGTH_M = 0.6;
const NOD_RAD = 0.07;
const NOD_PUSH_RAD = 0.05;
const NOD_BRAKE_RAD = -0.06;
const KNEE_DIP_M = 0.045;
const KNEE_DIP_AT_SPEED_M = 0.02;
const FRONT_LEG = { hip: -0.47, knee: 0.52 };
const REAR_LEG = { hip: -0.02, knee: 0.36 };
const LEGS_TOGETHER_RAD = 0.05;

export interface Limbs {
  hip: THREE.Object3D;
  knee: THREE.Object3D;
  arm: THREE.Object3D;
  /** Side of the body: 1 or -1 */
  s: number;
}

export interface Rider {
  group: THREE.Object3D;
  limbs: readonly Limbs[];
}

export interface RidingState {
  /** Steering input from -1 to 1 */
  steer: number;
  speed: number;
  isPushing: boolean;
  isBraking: boolean;
}

export interface RiderPose {
  /** Puts the rider on the deck after the scooter got its position */
  pose: (dt: number, riding: RidingState) => void;
  /** Gives the figure back its normal limbs */
  reset: () => void;
}

function placeLeg({ hip, knee, s: side }: Limbs, nod: number): void {
  const leg = side > 0 ? FRONT_LEG : REAR_LEG;
  hip.rotation.x = leg.hip - NOD_RAD - nod;
  hip.rotation.z = -side * LEGS_TOGETHER_RAD;
  knee.rotation.x = leg.knee;
}

const grip = new THREE.Vector3();

/**
 * Points the straight arm at its grip and fits its length, which also works for figures of another size.
 * `toRider` turns world coordinates into those of the figure.
 */
function placeArm(
  { arm, s: side }: Limbs,
  scooter: RiddenScooter,
  model: ScootersContent['model'],
  toRider: THREE.Matrix4,
): void {
  const { steering } = scooter;
  grip.set(-side * model.gripX, model.gripY, model.gripZ).sub(steering.position);
  grip.applyQuaternion(steering.quaternion).add(steering.position);
  grip.applyMatrix4(scooter.group.matrix).applyMatrix4(toRider).sub(arm.position);
  const distance = grip.length();
  arm.rotation.x = Math.atan2(-grip.z, -grip.y);
  arm.rotation.z = Math.asin(grip.x / distance);
  arm.scale.y = Math.max(0.6, Math.min(1.25, distance / ARM_LENGTH_M));
}

const wantedNod = (riding: RidingState) => {
  if (riding.isBraking) return NOD_BRAKE_RAD;
  return riding.isPushing ? NOD_PUSH_RAD : 0;
};

export function createRiderPose(
  scooter: RiddenScooter,
  rider: Rider,
  model: ScootersContent['model'],
): RiderPose {
  const { group: ridden, steering, parts } = scooter;
  const steeringAxis = new THREE.Vector3(0, Math.cos(model.steeringLean), Math.sin(model.steeringLean));
  const toRider = new THREE.Matrix4();
  let steeringAngle = 0;
  let wheelDistance = 0;
  let riderNod = 0;
  let isPosed = false;

  const moveSteeringAndWheels = (dt: number, speedShare: number, riding: RidingState) => {
    const wanted = riding.steer * (STEERING_RAD - STEERING_LESS_AT_SPEED_RAD * speedShare);
    steeringAngle += (wanted - steeringAngle) * Math.min(1, dt * 12);
    wheelDistance += riding.speed * dt;
    steering.quaternion.setFromAxisAngle(steeringAxis, -steeringAngle);
    parts.frontWheel.rotation.x = -wheelDistance / model.frontWheel.radius;
    parts.rearWheel.rotation.x = -wheelDistance / model.rearWheel.radius;
  };

  // The scooter drives towards -z, the figure looks towards +z: half a turn between them mirrors tilt and lean
  const placeRider = (dt: number, lean: number, speedShare: number, riding: RidingState) => {
    const figure = rider.group;
    const dip = (KNEE_DIP_M + KNEE_DIP_AT_SPEED_M * speedShare) * figure.scale.y;
    riderNod += (wantedNod(riding) - riderNod) * Math.min(1, dt * 5);
    figure.position.set(0, model.deckHeight - dip, model.riderZ).applyMatrix4(ridden.matrix);
    figure.rotation.set(
      NOD_RAD + riderNod - ridden.rotation.x,
      ridden.rotation.y + Math.PI,
      lean * RIDER_EXTRA_LEAN - ridden.rotation.z,
      'YXZ',
    );
    figure.updateMatrix();
  };

  return {
    pose(dt, riding) {
      isPosed = true;
      const speedShare = Math.min(1, Math.abs(riding.speed) / FULL_LEAN_MPS);
      const lean = riding.steer * speedShare * LEAN_RAD;
      moveSteeringAndWheels(dt, speedShare, riding);
      ridden.rotation.z -= lean;
      ridden.updateMatrix();
      placeRider(dt, lean, speedShare, riding);
      toRider.copy(rider.group.matrix).invert();
      for (const limbs of rider.limbs) {
        placeLeg(limbs, riderNod);
        placeArm(limbs, scooter, model, toRider);
      }
    },
    reset() {
      if (!isPosed) return;
      isPosed = false;
      for (const { hip, arm } of rider.limbs) {
        hip.rotation.z = 0;
        arm.rotation.z = 0;
        arm.scale.y = 1;
      }
    },
  };
}
