import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three';
import { expect, test } from 'vitest';
import { BusModel, type BusState } from '../../src/world/vehicles/bus-model';

/** A stand-in with the names of the parts that tools/models/buses.py writes */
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
  for (const name of ['body', 'glass', 'lamp', 'driver']) mesh(near, name);
  add(near, 'extras');
  for (const wing of ['1-a', '1-b', '2-a', '2-b', '3-a', '3-b']) add(near, `door-${wing}`);
  for (const place of ['front-left', 'front-right', 'rear-left', 'rear-right']) {
    add(near, `wheel-${place}`);
    add(far, `far-wheel-${place}`);
  }
  return model;
}

const standing: BusState = { distance: 10, speed: 0, seconds: 1, isAtStop: false, hasDriver: true };
const visible = (model: BusModel, name: string): boolean | undefined =>
  model.root.getObjectByName(name)?.visible;

test('far away the simple form is shown, and a phone leaves out passengers and handrails', () => {
  const bus = new BusModel(shape(), { hasExtras: false, near: 35 });
  expect(visible(bus, 'extras')).toBe(false);
  bus.update(standing);
  expect([visible(bus, 'near'), visible(bus, 'far')]).toEqual([true, false]);
  bus.update({ ...standing, distance: 36, hasDriver: false });
  expect([visible(bus, 'near'), visible(bus, 'far'), visible(bus, 'driver')]).toEqual([false, true, false]);
});

test('the doors open at a stop, the wings apart, and close again', () => {
  const bus = new BusModel(shape(), { hasExtras: true, near: 70 });
  const wing = (name: string) => bus.root.getObjectByName(name)?.position.z ?? 0;
  bus.update({ ...standing, isAtStop: true, seconds: 5 });
  expect(bus.openness).toBe(1);
  expect(wing('door-1-a')).toBeLessThan(0);
  expect(wing('door-1-b')).toBeGreaterThan(0);
  bus.update({ ...standing, seconds: 5 });
  expect(bus.openness).toBe(0);
  expect(Math.abs(wing('door-1-a')) + Math.abs(wing('door-1-b'))).toBe(0);
});

test('the wheels turn with the way driven', () => {
  const bus = new BusModel(shape(), { hasExtras: true, near: 70 });
  bus.update({ ...standing, speed: 0.48, seconds: 1 });
  expect(bus.root.getObjectByName('wheel-front-left')?.rotation.x).toBeCloseTo(-1);
});

test('the glass is see-through and the rest is painted', () => {
  const bus = new BusModel(shape(), { hasExtras: true, near: 70 });
  const material = (name: string) =>
    (bus.root.getObjectByName(name) as Mesh).material as MeshStandardMaterial;
  expect(material('glass').transparent).toBe(true);
  expect(material('body').transparent).toBe(false);
});

test('a part behind a joint has one door, one axle and no driver, and carries poles only if told to', () => {
  const model = shape();
  const near = model.getObjectByName('near') as Group;
  for (const name of ['driver', 'door-2-a', 'door-2-b', 'door-3-a', 'door-3-b', 'wheel-front-left'])
    near.getObjectByName(name)?.removeFromParent();
  const poles = new Group();
  poles.name = 'poles';
  model.add(poles);
  const tail = new BusModel(model, { hasExtras: true, near: 70 });
  tail.update({ ...standing, isAtStop: true, seconds: 5 });
  expect(tail.openness).toBe(1);
  expect(visible(tail, 'poles')).toBe(false);
});
