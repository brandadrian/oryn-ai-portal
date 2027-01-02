import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three';
import { expect, test } from 'vitest';
import models from '../../src/content/2027/models.json';
import { CarModel, type CarState } from '../../src/world/vehicles/car-model';
import { CAR_SHAPES, shapeOf } from '../../src/world/vehicles/car-shapes';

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
  expect(shapeOf('klein', 'car', 0)).not.toBe(shapeOf('klein', 'car', 1));
  expect(shapeOf('van', 'van', 3)).toBe(shapeOf('van', 'van', 0));
  expect(shapeOf('eigen', 'car', 4)).toBe('car-hatch');
});
