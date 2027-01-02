/* eslint-disable id-length, max-params, max-lines-per-function, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unnecessary-type-assertion, @typescript-eslint/no-unnecessary-type-conversion, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-never, max-lines -- stand-ins written like the former scripts they replace, removed with src/legacy */
// Runs the former scripts of the road traffic in Node with the real city data and compares
// geometry, street net and driving with the prints taken before the move to TypeScript.
// WRITE_PRINTS=1 npx vitest run tests/unit/road-traffic takes new prints. Goes away with src/legacy (plan-005, stage 6).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import * as T from 'three';
import { describe, expect, test, vi } from 'vitest';
import scootersContent from '../../../src/content/2027/scooters.json';
import * as env from './environment';

const PRINTS = 'tests/unit/road-traffic/prints.json';

vi.mock('../../../src/legacy/core/state.js', async () => ({ game: (await import('./environment')).game }));
vi.mock('../../../src/legacy/core/renderer.js', async () => {
  const e = await import('./environment');
  const Three = await import('three');
  return {
    C: e.camera,
    S: { add: (...o: unknown[]) => e.added.push(...o) },
    R: { shadowMap: {} },
    PI: Math.PI,
    atan2: Math.atan2,
    cos: Math.cos,
    sin: Math.sin,
    hypot: Math.hypot,
    cube: new Three.BoxGeometry(),
    tex: e.tex,
    mesh: (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, parent?: T.Object3D) => {
      const o = new Three.Mesh(geo, m);
      o.position.set(x, y, z);
      parent?.add(o);
      return o;
    },
  };
});
vi.mock('../../../src/legacy/people/people.js', async () => {
  const Three = await import('three');
  const hero = { group: new Three.Group(), limbs: [] };
  const people = Array.from({ length: 12 }, (_, i) => ({
    X: -100 + i * 9,
    Z: -120 + i * 5,
    U: -80 + i * 9,
    V: -110 + i * 5,
    L: 22,
    offset: i / 12,
    speed: 0.27,
    group: { visible: false, position: { x: 0, z: 0 } },
  }));
  return { car: new Three.Group(), shadow: () => 0, people, hero, blob: new Three.MeshBasicMaterial() };
});
vi.mock('../../../src/legacy/traffic/bus-rides.js', () => ({
  fitBus: () => 0,
  foldBellows: () => 0,
  pullTails: () => 0,
  boardLine: () => true,
  busStops: () => 0,
  followLine: (_ve: unknown, o: unknown[]) => o[0],
  busLines: [],
}));
vi.mock('../../../src/legacy/city/decks.js', async () => {
  const e = await import('./environment');
  return {
    sameHeight: () => true,
    sameLevel: () => true,
    trackVehicle: (ve: { y: number }) => (ve.y = 0),
    wheelHeight: (_ve: unknown, x: number, z: number) => e.game.ground(x, z),
    deckTop: () => null,
    levelAt: () => null,
    inHole: () => false,
    inRect: () => false,
    stripHeight: () => null,
  };
});
vi.mock('../../../src/legacy/city/districts.js', () => import('./environment'));
vi.mock('../../../src/legacy/people/player.js', async () => {
  const e = await import('./environment');
  return { hit: e.isBlocked, solid: e.isBlocked, MONUMENTS: [[-40, -80, 1.5]] };
});
vi.mock('../../../src/legacy/city/trees.js', () => ({
  collisions: [
    [-50, -70, 0.4],
    [-66, -52, 0.3],
    [20, 30, 0.5],
  ],
}));
vi.mock('../../../src/legacy/city/terrain.js', async () => ({
  footprint: (await import('./environment')).isBlocked,
}));
vi.mock('../../../src/legacy/ui/input.js', async () => ({ key: (await import('./environment')).key }));
vi.mock('../../../src/legacy/people/reactions.js', () => ({ clearPeople: () => true, honk: () => 0 }));
vi.mock('../../../src/legacy/audio/sound.js', () => ({
  sfxBump: () => 0,
  sfxDoor: () => 0,
  audio: null,
  burst: () => 0,
  gainNode: () => 0,
  phone: false,
  playing: () => false,
  sfxBus: null,
  tone: () => 0,
}));
vi.mock('../../../src/legacy/core/loaded-data.js', async () => ({
  data: (await import('./environment')).oldTown.buildings_roads,
  content: {
    scooters: (await import('../../../src/content/2027/scooters.json')).default,
    roadTraffic: (await import('../../../src/content/2027/road-traffic.json')).default,
    roadVehicles: (await import('../../../src/content/2027/road-vehicles.json')).default,
  },
}));
vi.mock('../../../src/legacy/core/quality/levels.js', () => ({
  DETAIL: { big: true, crowd: 30, lights: [60, 170], build: 4, cars: 14 },
  LEVEL: 'gut',
}));
vi.mock('../../../src/legacy/traffic/railway.js', () => ({ railAhead: () => false, onRails: () => false }));
vi.mock('../../../src/legacy/core/loop.js', () => ({ cityTime: 0 }));
vi.mock('../../../src/legacy/core/shapes.js', async () => {
  const Three = await import('three');
  return {
    blocks: [],
    slat: new Three.CylinderGeometry(0.5, 0.5, 1, 10),
    ball: new Three.SphereGeometry(0.5, 12, 8),
  };
});
vi.mock('../../../src/legacy/city/facades.js', () => ({
  dice(n: number) {
    let s = (Math.abs(Math.round(+n)) % 2147483646) + 1;
    for (let i = 0; i < 4; i++) s = (s * 16807) % 2147483647;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  },
}));
vi.mock('../../../src/legacy/city/district-build.js', () => ({
  ROAD_STYLE: {
    motorway: [11],
    trunk: [9],
    primary: [8.4],
    secondary: [7.6],
    tertiary: [6.6],
    residential: [5.4],
    unclassified: [5],
    living_street: [4.8],
    service: [3.4],
    pedestrian: [5],
    footway: [1.9],
    path: [1.3],
    track: [2.6],
    cycleway: [2.2],
  },
  SIDEWALK: new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified']),
}));
vi.mock('../../../src/legacy/traffic/bus-data.js', () => ({
  BUS_STOPS: [
    ['Marktplatz', -120, -150],
    ['Neudorf', 2167, -1426],
    ['Bahnhof', -60, 140],
  ],
}));
vi.mock('../../../src/legacy/ui/camera.js', async () => {
  const Three = await import('three');
  return { heroShadow: new Three.Object3D() };
});

env.installBrowser();

const hash = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);
const prints: Record<string, string> = {};
const saved = existsSync(PRINTS) ? (JSON.parse(readFileSync(PRINTS, 'utf8')) as Record<string, string>) : {};
const check = (name: string, value: unknown) => {
  prints[name] = hash(env.rounded(value));
  if (!process.env.WRITE_PRINTS) expect.soft(prints[name], name).toBe(saved[name]);
};

const { parts } = (await import('../../../src/legacy/parts.js')) as { parts: Record<string, unknown> };
Object.assign(parts, {
  renderer: await import('../../../src/legacy/core/renderer.js'),
  people: await import('../../../src/legacy/people/people.js'),
  busRides: await import('../../../src/legacy/traffic/bus-rides.js'),
  decks: await import('../../../src/legacy/city/decks.js'),
  districts: await import('../../../src/legacy/city/districts.js'),
  player: await import('../../../src/legacy/people/player.js'),
  trees: await import('../../../src/legacy/city/trees.js'),
  terrain: await import('../../../src/legacy/city/terrain.js'),
  input: await import('../../../src/legacy/ui/input.js'),
  reactions: await import('../../../src/legacy/people/reactions.js'),
  sound: await import('../../../src/legacy/audio/sound.js'),
  levels: await import('../../../src/legacy/core/quality/levels.js'),
  railway: await import('../../../src/legacy/traffic/railway.js'),
  loop: await import('../../../src/legacy/core/loop.js'),
  shapes: await import('../../../src/legacy/core/shapes.js'),
  facades: await import('../../../src/legacy/city/facades.js'),
  districtBuild: await import('../../../src/legacy/city/district-build.js'),
  busData: await import('../../../src/legacy/traffic/bus-data.js'),
  camera: await import('../../../src/legacy/ui/camera.js'),
});
// Loaded after the stand-ins, in the order of setup-all.js
const vehicles = await import('../../../src/legacy/traffic/vehicles.js');
const traffic = await import('../../../src/legacy/traffic/traffic.js');
const districtLife = await import('../../../src/legacy/traffic/district-life.js');
const scooters = await import('../../../src/legacy/traffic/scooters.js');
const { people } = await import('../../../src/legacy/people/people.js');
Object.assign(parts, { vehicles, traffic, districtLife, scooters });

interface Vehicle {
  x: number;
  z: number;
  a: number;
  v: number;
  ai: { s: number; from: number; to: number; path: unknown[] } | null;
  type: { kind: string };
}
const segPrint = (
  segs: {
    x: Float32Array;
    z: Float32Array;
    ok: number;
    lim: number;
    lane: boolean;
    exit?: boolean;
    to: unknown[];
  }[],
) => segs.map((s) => [s.x, s.z, s.ok, s.lim, s.lane, !!s.exit, s.to.map((o) => segs.indexOf(o as never))]);
const fleetPrint = () =>
  (vehicles.fleet as Vehicle[]).map((ve) => [
    ve.type.kind,
    ve.x,
    ve.z,
    ve.a,
    ve.v,
    ve.ai ? [ve.ai.s, ve.ai.from, ve.ai.to, ve.ai.path.length] : 0,
  ]);

describe('road traffic compared with the former scripts', () => {
  test('setup', () => {
    env.seedRandom(7);
    vehicles.setup();
    traffic.setup();
    districtLife.setup();
    scooters.setup();
    check('plates', env.paintings[0]);
  });

  test('bodies', () => {
    const V = vehicles.VEHICLES as Record<
      'klein' | 'eigen' | 'van' | 'bus' | 'post' | 'gelenk' | 'doppel',
      never
    >;
    for (const [i, paint] of vehicles.CAR_PAINTS.entries()) {
      check(`car ${i}`, env.geometryPrint(vehicles.carBody(V.klein, paint, i * 7 + 1) as T.BufferGeometry));
    }
    check('own car', env.geometryPrint(vehicles.carBody(V.eigen, 0x1c5148, 10) as T.BufferGeometry));
    for (const [i, paint] of vehicles.VAN_PAINTS.entries())
      check(`van ${i}`, env.geometryPrint(vehicles.vanBody(V.van, paint, i * 7 + 1) as T.BufferGeometry));
    for (const [kind, parts] of [
      ['bus', 1],
      ['post', 1],
      ['gelenk', 2],
      ['doppel', 3],
    ] as const)
      for (let part = 0; part < parts; part++)
        check(`${kind} ${part}`, env.geometryPrint(vehicles.busBody(V[kind], part) as T.BufferGeometry));
    check('types', V);
  });

  test('street net of the old town', () => {
    check('gap', traffic.GAP.d);
    check('segs', segPrint(traffic.segs));
  });

  test('traffic in the old town', () => {
    env.seedRandom(11);
    for (let step = 0; step < 900; step++) {
      vehicles.lifeStep(1 / 30);
      if (step % 30 === 0) check(`traffic ${step}`, fleetPrint());
      if (step === 450) {
        env.game.x = 60;
        env.game.z = 100;
      }
    }
  });

  test('driving the own car', () => {
    env.game.x = env.game.cx;
    env.game.z = env.game.cz;
    env.game.a = env.game.ca;
    vehicles.toggleRide(false);
    const track: number[][] = [];
    for (let step = 0; step < 400; step++) {
      env.keys.clear();
      if (step > 300) env.keys.add('Space');
      vehicles.driveVehicle(1 / 30, step < 250 ? 1 : step < 280 ? -1 : 0, Math.sin(step / 40));
      track.push([env.game.x, env.game.z, env.game.a, env.game.v, env.game.slide, env.game.steerNow]);
      if (step % 50 === 0) check(`drive ${step}`, track);
    }
    vehicles.toggleRide(false);
    check('after driving', [env.game.x, env.game.z, env.game.drive]);
  });

  test('street net and traffic outside the old town', () => {
    env.game.x = 760;
    env.game.z = 40;
    env.loadTilesAround(env.game.x, env.game.z, 420);
    env.seedRandom(13);
    for (let step = 0; step < 4000 && !districtLife.lifeNet(); step++) districtLife.districtLife(1 / 30);
    const net = districtLife.lifeNet() as { segs: Parameters<typeof segPrint>[0] };
    check('district segs', segPrint(net.segs));
    for (let step = 0; step < 300; step++) {
      districtLife.districtLife(1 / 30);
      vehicles.lifeStep(1 / 30);
      if (step % 30 === 0) check(`district traffic ${step}`, fleetPrint());
    }
    const furnished = [...env.districts.tiles.values()]
      .filter((t) => t.life)
      .map((t) => [
        t.key,
        (t.life as { lamps: unknown; cars: unknown }).lamps,
        (t.life as { cars: unknown }).cars,
      ]);
    check('lamps and parked cars', furnished);
    check(
      'passers-by',
      (people as unknown as Record<string, unknown>[]).map((p) => [p.X, p.Z, p.U, p.V, p.L, p.speed]),
    );
  });

  test('scooters', () => {
    const meshes = env.added.filter((o): o is T.InstancedMesh => o instanceof T.InstancedMesh);
    check(
      'scooter models',
      meshes.map((o) => env.geometryPrint(o.geometry)),
    );
    const zone = scootersContent.parking.places[0] ?? { x: 0, z: 0 };
    env.game.x = zone.x;
    env.game.z = zone.z + 10;
    env.loadTilesAround(env.game.x, env.game.z, 250);
    for (let step = 0; step < 3000; step++) (scooters.rentalScooters as { update: () => void }).update();
    const list = (scooters.rentalScooters as { list: Vehicle[] }).list;
    check(
      'parked scooters',
      list.map((s) => [s.x, s.z, s.a, (s as unknown as { livery: number }).livery]),
    );
    expect(list.length).toBeGreaterThan(0);
    if (process.env.WRITE_PRINTS) writeFileSync(PRINTS, JSON.stringify(prints, null, 1) + '\n');
  });
});
