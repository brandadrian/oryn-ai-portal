// A near figure with a skeleton: bends the bones of a loaded model into a pose
import { Quaternion, SkinnedMesh, Vector3, type Object3D } from 'three';
import type { LimbAngles, Pose } from '../../domain/people/gait';

const SIDEWAYS = new Vector3(1, 0, 0);
const UPWARDS = new Vector3(0, 1, 0);

export interface Joint {
  bone: Object3D;
  rest: Quaternion;
  /** Turn of the parent when the model rests, seen from the model */
  parent: Quaternion;
}

/**
 * Bends a bone about an axis of the whole figure, whatever way the bone itself points. Bones of one limb
 * are bent one after the other, each on top of its parent.
 */
function bend({ bone, rest, parent }: Joint, axis: Vector3, angle: number): void {
  bone.quaternion
    .setFromAxisAngle(axis, angle)
    .multiply(parent)
    .multiply(rest)
    .premultiply(turn.copy(parent).invert());
}
const turn = new Quaternion();

/** Turns a bone by a rotation that is given for the whole figure, such as that of a joint of the simple figure. */
export function follow({ bone, rest, parent }: Joint, rotation: Quaternion): void {
  bone.quaternion.copy(turn.copy(parent).invert()).multiply(rotation).multiply(parent).multiply(rest);
}

/** Turns a bone further, on top of the turn that it has. */
export function nudge({ bone, parent }: Joint, rotation: Quaternion): void {
  bone.quaternion.premultiply(parent).premultiply(rotation).premultiply(turn.copy(parent).invert());
}

/** Moves a bone along an axis of the whole figure. */
export function moveAlong({ bone, parent }: Joint, axis: Vector3, metres: number): void {
  bone.position.addScaledVector(way.copy(axis).applyQuaternion(turn.copy(parent).invert()), metres);
}
const way = new Vector3();

export function restingJoint(model: Object3D, name: string): Joint {
  const bone = model.getObjectByName(name);
  if (!bone) throw new Error(`The model has no bone ${name}`);
  const parent = new Quaternion();
  for (let above = bone.parent; above && above !== model; above = above.parent)
    parent.premultiply(above.quaternion);
  return { bone, rest: bone.quaternion.clone(), parent };
}

export class ModelPerson {
  /** Not part of the scene: NearBatch draws the body */
  readonly model: Object3D;
  readonly body: SkinnedMesh;
  #joints: Record<string, Joint>;

  constructor(model: Object3D) {
    this.model = model;
    const names = ['spine_02', 'head'];
    for (const side of ['l', 'r'])
      names.push(...['thigh', 'calf', 'foot', 'upperarm', 'lowerarm'].map((bone) => `${bone}_${side}`));
    this.#joints = Object.fromEntries(names.map((name) => [name, restingJoint(model, name)]));
    const body = model.getObjectByProperty('isSkinnedMesh', true);
    if (!(body instanceof SkinnedMesh)) throw new Error('The model has no body with a skeleton');
    this.body = body as SkinnedMesh;
  }

  pose({ left, right, twist, headTurn }: Pose): void {
    this.#side('l', left);
    this.#side('r', right);
    this.#bend('spine_02', UPWARDS, twist);
    this.#bend('head', UPWARDS, headTurn);
    this.model.updateMatrixWorld(true);
  }

  #side(side: 'l' | 'r', angles: LimbAngles): void {
    this.#bend(`thigh_${side}`, SIDEWAYS, angles.hip);
    this.#bend(`calf_${side}`, SIDEWAYS, angles.knee);
    this.#bend(`foot_${side}`, SIDEWAYS, angles.foot);
    this.#bend(`upperarm_${side}`, SIDEWAYS, angles.shoulder);
    this.#bend(`lowerarm_${side}`, SIDEWAYS, angles.elbow);
  }

  #bend(name: string, axis: Vector3, angle: number): void {
    const joint = this.#joints[name];
    if (joint) bend(joint, axis, angle);
  }
}
