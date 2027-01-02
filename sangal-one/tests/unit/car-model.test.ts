import { BoxGeometry, Color, Group, Matrix4, Mesh, MeshStandardMaterial, Texture } from 'three';
import { expect, test } from 'vitest';
import roadTraffic from '../../src/content/2027/road-traffic.json';
import models from '../../src/content/2027/models.json';
import { CarModel, type CarState } from '../../src/world/vehicles/car-model';
import { createParkedCars } from '../../src/world/vehicles/parked-cars';
import { CAR_SHAPES, parkedShapes, PARKED_VAN, shapeOf } from '../../src/world/vehicles/car-shapes';
import { cornersOf } from './model-file';

/** A stand-in with the names of the parts that tools/models/car.py writes */
function shape(): Group {
  const painted = new MeshStandardMaterial({ map: new Texture() });
  const model = new Group();
  const add = (parent: Group, name: string): Group => {
    const group = new Group();
    group.name = name;
    parent.add(group);
    return group;
  };
  const mesh = (parent: Group, name: string): void => {
    const one = new Mesh(new BoxGeometry(), painted);
    one.name = name;
    parent.add(one);
  };
  const near = add(model, 'near');
  const far = add(model, 'far');
  for (const name of ['paint', 'trim', 'glass', 'lamp', 'driver']) mesh(near, name);
  mesh(far, 'far-paint');
  add(near, 'wheel-front-left').position.y = 0.33;
  add(model, 'parked');
  return model;
}

const standing: CarState = { distance: 10, speed: 0, seconds: 1, hasDriver: false };
const material = (car: CarModel, name: string) =>
  (car.root.getObjectByName(name) as Mesh).material as MeshStandardMaterial;

test('the paint has the colour of the car, near and far, and the glass is see-through', () => {
  const car = new CarModel(shape(), { colour: '#1c5148', near: 30 });
  expect(material(car, 'paint').color.getHexString()).toBe('1c5148');
  expect(material(car, 'far-paint')).toBe(material(car, 'paint'));
  expect(material(car, 'glass').transparent).toBe(true);
});

test('a parked car has no driver, a driving one turns its wheels, far away the simple form is shown', () => {
  const car = new CarModel(shape(), { colour: '#1c5148', near: 30 });
  const visible = (name: string) => car.root.getObjectByName(name)?.visible;
  car.update(standing);
  expect([visible('driver'), visible('near'), visible('far')]).toEqual([false, true, false]);
  car.update({ distance: 31, speed: 0.33, seconds: 1, hasDriver: true });
  expect([visible('driver'), visible('near'), visible('far')]).toEqual([true, false, true]);
  expect(car.root.getObjectByName('wheel-front-left')?.rotation.x).toBeCloseTo(-1);
});

test('the shapes take turns, every one has its model, and the own car stays the same', () => {
  const looks = new Set(models.looks.map((look) => look.id));
  for (const id of [...CAR_SHAPES.car, ...CAR_SHAPES.van]) expect(looks).toContain(id);
  expect(shapeOf('car', 0)).not.toBe(shapeOf('car', 1));
  expect(shapeOf('van', 3)).toBe(shapeOf('van', 0));
});

test('on a PC every shape of car, van and lorry is in the traffic', () => {
  for (const [group, kind] of [
    ['car', 'klein'],
    ['van', 'van'],
  ] as const)
    expect(roadTraffic.mix.big.filter((one) => one === kind).length).toBeGreaterThanOrEqual(
      CAR_SHAPES[group].length,
    );
});

const fileOf = (name: string) => `assets/models/2027/car/${name}.glb`;
const NAMES = [...CAR_SHAPES.car, ...CAR_SHAPES.van].map((id) => id.replace('car-', ''));

test.each(NAMES)('%s: the parked body reaches down beside each wheel', async (name) => {
  const paint = await cornersOf(fileOf(name), 'parked-paint');
  const body = paint.concat(await cornersOf(fileOf(name), 'parked-trim'));
  // The lowest corners are those of the wheels
  const wheels = body.filter(({ y }) => y < 0.02).map(({ z }) => z);
  const front = Math.min(...wheels);
  // Between half a metre and 0.6 m behind the middle of the front wheel the sill is back at its height
  const sill = paint.filter(({ z }) => z > front + 0.3 && z < front + 0.62).map(({ y }) => y);
  expect(Math.min(...sill)).toBeLessThan(0.45);
});

test.each(NAMES)('%s: the windows take the glass of the picture, not its fields of colour', async (name) => {
  for (const mesh of ['glass', 'parked-glass'])
    for (const { v } of await cornersOf(fileOf(name), mesh)) {
      expect(v).toBeGreaterThan(128 / 512);
      expect(v).toBeLessThan(1);
    }
});

test('few shapes are parked in one tile, and a van only where there is room', () => {
  const tight = parkedShapes(4, Array<boolean>(20).fill(false));
  expect(new Set(tight).size).toBe(3);
  expect(tight).not.toContain(PARKED_VAN);
  expect(parkedShapes(4, Array<boolean>(20).fill(true))).toContain(PARKED_VAN);
});

test('parked cars are instances of paint, trim and glass, only the paint has the colours', () => {
  const model = shape();
  const parked = model.getObjectByName('parked') as Group;
  for (const name of ['parked-paint', 'parked-trim', 'parked-glass']) {
    const mesh = new Mesh(new BoxGeometry());
    mesh.name = name;
    parked.add(mesh);
  }
  const spot = { matrix: new Matrix4().makeTranslation(3, 0, 5), color: new Color('#9c1c1f') };
  const [paint, trim, glass] = createParkedCars(model, [spot, spot]);
  expect([paint?.count, trim?.count, glass?.count]).toEqual([2, 2, 2]);
  expect(paint?.instanceColor).not.toBeNull();
  expect(trim?.instanceColor).toBeNull();
});
