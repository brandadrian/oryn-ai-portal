import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
} from 'three';
import { Scene, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from 'three';
import { expect, test } from 'vitest';
import models from '../../src/content/2027/models.json';
import { nearColours } from '../../src/domain/people/near-colours';
import { poseAt } from '../../src/domain/people/gait';
import { passerLook } from '../../src/domain/people/passer-look';
import { createRandom } from '../../src/shared/random';
import { CrowdBatch } from '../../src/world/people/crowd-batch';
import { ModelPerson } from '../../src/world/people/model-person';
import { NearBatch } from '../../src/world/people/near-batch';

const SIDES = ['l', 'r'];
const JOINTS = ['thigh', 'calf', 'foot', 'upperarm', 'lowerarm'];

/** A body with the bones that tools/models/build_people.py writes */
function person(look: MeshStandardMaterial): ModelPerson {
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
  const body = new SkinnedMesh(shape, look);
  const names = ['spine_02', 'head', ...SIDES.flatMap((side) => JOINTS.map((joint) => `${joint}_${side}`))];
  const bones = names.map((name) => Object.assign(new Bone(), { name }));
  const model = new Group().add(body, ...bones);
  body.bind(new Skeleton(bones));
  return new ModelPerson(model);
}

const colours = nearColours(passerLook(4, createRandom(1)), 4, false);
const bodiesIn = (scene: Scene) => scene.children.filter((child) => child instanceof InstancedMesh);

test('everybody with the same look is drawn in one call, each in an own place', () => {
  const scene = new Scene();
  const batch = new NearBatch(scene, 3);
  const [plain, striped] = [new MeshStandardMaterial(), new MeshStandardMaterial()];
  batch.clear();
  for (const [i, look] of [plain, plain, striped, plain].entries()) {
    const one = person(look);
    one.pose(poseAt(0, 0, 0, i));
    batch.add(one, new Matrix4().makeTranslation(i, 0, 0), colours);
  }
  batch.finish();
  // The fourth is one too many
  expect(bodiesIn(scene).map(({ count }) => count)).toEqual([2, 1]);
  const place = new Matrix4();
  bodiesIn(scene)[0]?.getMatrixAt(1, place);
  expect(new Vector3().setFromMatrixPosition(place).x).toBe(1);
  batch.clear();
  expect(bodiesIn(scene).map(({ count }) => count)).toEqual([0, 0]);
});

test('people differ, and the shirt below a jacket is never as dark as the jacket', () => {
  const random = createRandom(3);
  const crowd = Array.from({ length: 24 }, (_, number) =>
    nearColours(passerLook(number, random), number, false),
  );
  expect(new Set(crowd.map((one) => JSON.stringify(one))).size).toBe(24);
  for (const part of ['skin', 'hair', 'top', 'bottom'] as const)
    expect(new Set(crowd.map((one) => one[part])).size, part).toBeGreaterThan(3);
  for (const { top, second } of crowd) expect(second).not.toBe(top);
});

test('every look of the people has a map of its parts, and both sexes have at least three looks', () => {
  const { man, woman } = models.people.looks;
  for (const id of [...man, ...woman])
    expect(models.looks.find((look) => look.id === id)).toHaveProperty('parts');
  expect(Math.min(man.length, woman.length)).toBeGreaterThanOrEqual(3);
});

test('the shadow and the glass of a near person are drawn with those of the others', () => {
  const scene = new Scene();
  const shadow = new MeshStandardMaterial();
  const face = new MeshStandardMaterial();
  const shapes = {
    shadow: new SphereGeometry(),
    glass: new SphereGeometry(),
    coat: new SphereGeometry(),
    face: new SphereGeometry(),
  };
  const passer = (isModelled: boolean) => {
    const group = new Group();
    const glass = new Mesh(shapes.glass, new MeshStandardMaterial({ transparent: true }));
    glass.userData.isHeld = true;
    const front = new Mesh(shapes.face, face);
    front.userData.detail = true;
    group.add(
      new Mesh(shapes.shadow, shadow),
      glass,
      new Mesh(shapes.coat, new MeshStandardMaterial()),
      front,
    );
    group.userData.isModelled = isModelled;
    return { group };
  };
  new CrowdBatch(scene, [face], shadow).batch([passer(true), passer(false)], passer(false));
  const countOf = (shape: BufferGeometry) =>
    bodiesIn(scene).find(({ geometry }) => geometry === shape)?.count;
  expect([shapes.shadow, shapes.glass, shapes.coat, shapes.face].map(countOf)).toEqual([3, 3, 2, 2]);
});
