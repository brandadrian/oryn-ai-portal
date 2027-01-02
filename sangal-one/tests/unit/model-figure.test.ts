import { Bone, Group, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import models from '../../src/content/2027/models.json';
import { createModelFigure } from '../../src/world/people/player/model-figure';
import type { PlayerLimbs } from '../../src/world/people/player/limbs';

const EYES = { x: 0.032, y: 1.64, z: 0.14 };

function bone(name: string, parent: Object3D, x: number, y: number): Bone {
  const created = new Bone();
  created.name = name;
  created.position.set(x, y, 0);
  parent.add(created);
  return created;
}

/** Just the bones, as they come from tools/models/build_people.py. */
function createModel(): Group {
  const model = new Group();
  bone('head', model, 0, 1.55);
  for (const [side, x] of [
    ['l', 0.1],
    ['r', -0.1],
  ] as const) {
    const calf = bone(`calf_${side}`, bone(`thigh_${side}`, model, x, 0.9), 0, -0.42);
    bone(`foot_${side}`, calf, 0, -0.42);
    bone(
      `hand_${side}`,
      bone(`lowerarm_${side}`, bone(`upperarm_${side}`, model, 2 * x, 1.4), 0, -0.3),
      0,
      -0.3,
    );
  }
  return model;
}

const createLimbs = (side: number): PlayerLimbs => {
  const limbs = { hip: new Group(), knee: new Group(), arm: new Group(), s: side };
  limbs.arm.position.z = -0.005;
  return limbs;
};

function createFigure() {
  const model = createModel();
  const [right, left] = [createLimbs(-1), createLimbs(1)];
  const features = new Group();
  const figure = createModelFigure(model, { limbs: [right, left], head: new Group() }, features, EYES);
  const placeOf = (name: string): Vector3 => {
    figure.updateMatrixWorld(true);
    return model.getObjectByName(name)?.getWorldPosition(new Vector3()) ?? new Vector3();
  };
  return { model, right, left, features, placeOf };
}

describe('the modelled figure of the player (FR-125)', () => {
  it('moves the leg of the same side as the simple figure', () => {
    const { left, placeOf } = createFigure();
    left.hip.rotation.x = -0.5;
    expect(placeOf('calf_l').z).toBeGreaterThan(0.15);
    expect(placeOf('calf_r').z).toBeCloseTo(0);
  });

  it('punches with the right arm, which goes up and forward', () => {
    const { right, placeOf } = createFigure();
    const resting = placeOf('hand_r');
    right.arm.rotation.x = -1.4;
    right.arm.position.z += 0.1;
    const punching = placeOf('hand_r');
    expect(punching.z).toBeGreaterThan(resting.z + 0.4);
    expect(punching.y).toBeGreaterThan(resting.y + 0.3);
  });

  it('holds a handlebar where the stretched arm of the simple figure ends', () => {
    const { left, placeOf } = createFigure();
    left.arm.position.set(0.2, 1.37, -0.005);
    left.arm.rotation.x = -0.9;
    left.arm.scale.y = 0.95;
    const grip = new Vector3(0, -0.57, 0).applyEuler(left.arm.rotation).add(left.arm.position);
    // The wrist is a little short of the palm
    expect(placeOf('hand_l').distanceTo(grip)).toBeLessThan(0.12);
  });

  it('wears hair and glasses on the head', () => {
    const { model, features } = createFigure();
    expect(features.parent).toBe(model.getObjectByName('head'));
  });

  it('exists for both characters of 2027', () => {
    expect(Object.keys(models.players).sort()).toEqual(['saba', 'ueli']);
  });
});
