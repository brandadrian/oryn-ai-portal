import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Scene,
  Vector3,
} from 'three';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import models from '../../src/content/2027/models.json';
import { SeatedPeople } from '../../src/world/people/seated-people';

interface Gltf {
  nodes: { name: string; children?: number[] }[];
}
function nodesOf(file: string): string[] {
  const data = readFileSync(`public/${file}`);
  const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString()) as Gltf;
  return gltf.nodes.map(({ name }) => name);
}

const FIGURES = [
  'passenger-man',
  'passenger-man-older',
  'passenger-woman',
  'passenger-woman-bob',
  'driver-man-older',
  'driver-woman',
];

function figures(): Group {
  const model = new Group();
  for (const name of FIGURES) {
    const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    mesh.name = name;
    model.add(mesh);
  }
  return model;
}

/** A bus with a driver and five passengers in a row */
function busAt(scene: Scene, x: number): Group {
  const bus = new Group();
  bus.position.set(x, 0, 0);
  const extras = new Group();
  extras.name = 'extras';
  for (const name of ['driver', 'seat-0', 'seat-1', 'seat-2', 'seat-3', 'seat-4']) {
    const seat = new Object3D();
    seat.name = name;
    seat.position.z = name === 'driver' ? -5 : Number(name.at(-1));
    (name === 'driver' ? bus : extras).add(seat);
  }
  bus.add(extras);
  scene.add(bus);
  return bus;
}

function city(most = 20) {
  const scene = new Scene();
  const people = new SeatedPeople({ most, near: 40 });
  scene.add(people.root);
  people.dress(figures());
  const meshes = () => people.root.children.filter((child) => child instanceof InstancedMesh);
  const seated = () => meshes().reduce((sum, { count }) => sum + count, 0);
  return { scene, people, meshes, seated };
}
const camera = new Vector3();

test('the file holds every figure, and the vehicles say where people sit', () => {
  const fileOf = (id: string) => models.models.find((model) => model.id === id)?.file ?? '';
  expect(nodesOf(fileOf('people-seated'))).toEqual(expect.arrayContaining(FIGURES));
  for (const { id, file } of models.models) {
    if (!/^(bus|car|train)-/.test(id)) continue;
    const nodes = nodesOf(file);
    if (/^car-|-man$|-post$|front$|head$/.test(id)) expect(nodes, id).toContain('driver');
    if (id.startsWith('bus-')) expect(nodes, id).toContain('seat-0');
  }
});

test('two full buses are drawn with one mesh for each figure', () => {
  const { scene, people, meshes, seated } = city();
  people.add(busAt(scene, 0));
  people.add(busAt(scene, 10));
  people.update(camera);
  expect(seated()).toBe(12);
  expect(meshes().length).toBe(6);
  expect(meshes().filter(({ visible }) => visible).length).toBe(6);
});

test('people move along with their vehicle', () => {
  const { scene, people, meshes } = city();
  const bus = busAt(scene, 0);
  people.add(bus);
  bus.position.x = 7;
  people.update(camera);
  const matrix = new Matrix4();
  for (const mesh of meshes())
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      expect(new Vector3().setFromMatrixPosition(matrix).x).toBe(7);
    }
});

test('seats stay empty without driver, without passengers, far away and after the tile is gone', () => {
  const { scene, people, seated } = city();
  const bus = busAt(scene, 0);
  people.add(bus);
  const countWith = (change: () => void) => {
    change();
    people.update(camera);
    return seated();
  };
  const part = (name: string) => bus.getObjectByName(name) ?? new Object3D();
  expect(countWith(() => (part('driver').visible = false))).toBe(5);
  expect(countWith(() => (part('extras').visible = false))).toBe(0);
  expect(countWith(() => (part('driver').visible = true))).toBe(1);
  expect(countWith(() => (bus.visible = false))).toBe(0);
  expect(countWith(() => (bus.visible = true))).toBe(1);
  expect(countWith(() => bus.position.setX(60))).toBe(0);
  expect(countWith(() => bus.position.setX(0))).toBe(1);
  expect(countWith(() => bus.removeFromParent())).toBe(0);
});

test('only the nearest people are shown', () => {
  const { scene, people, meshes, seated } = city(4);
  people.add(busAt(scene, 30));
  people.add(busAt(scene, 3));
  people.update(camera);
  expect(seated()).toBe(4);
  const matrix = new Matrix4();
  for (const mesh of meshes())
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      expect(new Vector3().setFromMatrixPosition(matrix).x).toBe(3);
    }
});
