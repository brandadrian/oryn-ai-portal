import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Scene, Texture, Vector3 } from 'three';
import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import models from '../../src/content/2027/models.json';
import { TANGO_LOOKS, TANGO_NOSE, TangoCar } from '../../src/world/vehicles/tango-model';
import { loadTango } from '../../src/world/vehicles/tango-loading';
import { SignTexture } from '../../src/world/vehicles/sign-texture';
import type { TrainCarMesh } from '../../src/world/vehicles/train-types';
import { TrainBody } from '../../src/world/vehicles/train-body';
import { createTrainBuilder } from '../../src/world/vehicles/train-builder';
import { PARTS, setBack, widthAt } from '../../src/world/vehicles/train-model';
import { createTrainSigns } from '../../src/world/vehicles/train-signs';

const NAMES = [
  ...['body', 'glass', 'people', 'driver', 'yellow'],
  ...['lamp-front', 'lamp-tail', 'pan-up', 'pan-down'],
];

function shape(): Group {
  const painted = new MeshStandardMaterial({ map: new Texture() });
  const model = new Group();
  for (const [form, names] of [
    ['near', NAMES],
    ['far', ['far-body']],
  ] as const) {
    const group = new Group();
    group.name = form;
    for (const name of names) {
      const mesh = new Mesh(new BoxGeometry(), painted);
      mesh.name = name;
      group.add(mesh);
    }
    model.add(group);
  }
  return model;
}

test('the front has a driver, white lamps and the collector up, the back red lamps and it folded', () => {
  const namesOf = (isBack: boolean) => {
    const { root } = new TangoCar(shape(), { near: 30, hasPeople: false, isBack });
    return NAMES.filter((name) => root.getObjectByName(name));
  };
  expect(namesOf(false)).toEqual(['body', 'glass', 'driver', 'yellow', 'lamp-front', 'pan-up']);
  expect(namesOf(true)).toEqual(['body', 'glass', 'yellow', 'lamp-tail', 'pan-down']);
});

test('far away the simple form is shown', () => {
  const car = new TangoCar(shape(), { near: 30, hasPeople: true, isBack: false });
  const seen = () => ['near', 'far'].map((name) => car.root.getObjectByName(name)?.visible);
  expect(seen()).toEqual([true, false]);
  car.update(40);
  expect(seen()).toEqual([false, true]);
});

test('the models replace all plain pieces together, and a missing file keeps them', async () => {
  const pieces = () =>
    [0, 1].map((part) => ({ part, g: new Group(), body: new Mesh(), glass: new Mesh() }) as TrainCarMesh);
  const load = async (loadModel: (look: string) => Promise<Group | null>) => {
    const cars = pieces();
    await loadTango(cars, { loadModel, detailed: true }, 1, () => undefined);
    return cars.map(({ body, glass, model }) => [body.visible, glass.visible, !!model]);
  };
  expect(await load(() => Promise.resolve(shape()))).toEqual(Array(2).fill([false, false, true]));
  const isShort = (look: string) => look.endsWith('short');
  expect(await load((look) => Promise.resolve(isShort(look) ? null : shape()))).toEqual(
    Array(2).fill([true, true, false]),
  );
});

test('the files are asked for once, when a train is near and the game has started', () => {
  const loadModel = vi.fn(() => Promise.resolve(null));
  const camera = new Vector3(0, 0, 1000);
  let isStarted = false;
  const straight = Float32Array.from({ length: 200 }, (_, metre) => metre);
  const level = new Float32Array(200);
  const body = new TrainBody({
    scene: new Scene(),
    tracks: [{ count: 200, x: straight, y: level, z: level, kind: new Uint8Array(200) }],
    bodywork: createTrainBuilder,
    paintwork: new MeshStandardMaterial(),
    signTexture: () => new SignTexture({ share: 1, upload: () => undefined }, {} as HTMLCanvasElement),
    shadow: () => undefined,
    detailed: false,
    lamp: 0,
    cameraPosition: camera,
    unitNames: [],
    rideText: () => '',
    vehicleType: {},
    driverAi: null,
    loadModel,
    mayLoad: () => isStarted,
  });
  const model = body.create();
  const pose = () => {
    body.pose(model, { dir: 0, s: 100, v: 0, ref: '', dest: '', colour: '', stops: [], unit: 0, model });
    return loadModel.mock.calls.length;
  };
  expect(pose()).toBe(0);
  camera.z = 50;
  expect(pose()).toBe(0);
  isStarted = true;
  expect([pose(), pose()]).toEqual([6, 6]);
});

test('the destination lies on the front of the model', () => {
  const signs = createTrainSigns(0, false, TANGO_NOSE).getAttribute('position');
  const half = (PARTS[0]?.len ?? 0) / 2;
  const front = Array.from({ length: signs.count }, (_, i) => [signs.getY(i), signs.getZ(i)] as const).filter(
    ([y, z]) => y > 2.8 && z < 2 - half,
  );
  expect(front.length).toBeGreaterThan(0);
  for (const [y, z] of front) expect(z).toBeCloseTo(-half + setBack(y, TANGO_NOSE) - 0.03);
});

/** Largest and smallest place of a mesh in a file, from its accessor */
function boundsOf(look: string, mesh: string): { min: number[]; max: number[] } {
  const entry = models.models.find(({ id }) => id === look);
  const file = readFileSync(`public/${entry?.file ?? ''}`);
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))) as {
    nodes: { name: string; mesh?: number }[];
    meshes: { primitives: { attributes: { POSITION: number } }[] }[];
    accessors: { min: number[]; max: number[] }[];
  };
  const node = gltf.nodes.find(({ name }) => name === mesh);
  const at = gltf.meshes[node?.mesh ?? -1]?.primitives[0]?.attributes.POSITION ?? -1;
  return gltf.accessors[at] ?? { min: [], max: [] };
}

test('each piece is as long and wide as the piece of the train it stands for', () => {
  PARTS.forEach(({ len }, part) => {
    const { min, max } = boundsOf(TANGO_LOOKS[part] ?? '', 'glass');
    expect(max[0]).toBeCloseTo(widthAt(2), 1);
    const far = boundsOf(TANGO_LOOKS[part] ?? '', 'far-body');
    expect((far.max[2] ?? 0) - (far.min[2] ?? 0)).toBeCloseTo(len, 1);
    expect(min[2]).toBeGreaterThan(-len / 2);
  });
});
