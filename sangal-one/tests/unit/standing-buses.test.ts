import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Texture,
} from 'three';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import buses from '../../src/content/2027/buses.json';
import station from '../../src/content/2027/station.json';
import { BUS_LENGTH_M } from '../../src/world/places/station/buses';
import { TrackGrid } from '../../src/world/places/station/track-grid';
import { StandingBuses } from '../../src/world/vehicles/standing-buses';

const { axes, tiles } = station;
const grid = new TrackGrid(
  { origin: [axes.origin[0] ?? 0, axes.origin[1] ?? 0], along: [axes.along[0] ?? 0, axes.along[1] ?? 0] },
  [],
);

test('the displays show lines that stop at the station', () => {
  for (const { line, destination } of station.buses) {
    const found = buses.lines.find((entry) => entry.ref === line && entry.destination === destination);
    expect(found?.stops.map((stop) => buses.stops[stop]?.name)).toContain('St. Gallen Bahnhof');
  }
});

test('every bus stands with its whole length on one tile that draws the square', () => {
  const { origin, tile } = JSON.parse(readFileSync('public/data/2027/tiles/index.json', 'utf8')) as {
    origin: [number, number];
    tile: number;
  };
  for (const { from, across } of station.buses) {
    const keys = [0, BUS_LENGTH_M / 2, BUS_LENGTH_M].map((along) => {
      const [x, z] = grid.spot(from + along, across);
      return `${Math.floor((x - origin[0]) / tile)},${Math.floor((z - origin[1]) / tile)}`;
    });
    expect(new Set(keys).size).toBe(1);
    const place = (tiles as Record<string, { parts: string[] } | undefined>)[keys[0] ?? ''];
    expect(place?.parts).toContain('square');
  }
});

function modelOf(names: string[]): Group {
  const painted = new MeshStandardMaterial({ map: new Texture() });
  const model = new Group();
  for (const [form, parts] of [
    ['near', names],
    ['far', ['far-body']],
  ] as const) {
    const group = new Group();
    group.name = form;
    for (const name of parts) {
      const mesh = new Mesh(new BoxGeometry(), painted);
      mesh.name = name;
      group.add(mesh);
    }
    model.add(group);
  }
  return model;
}

const sign = new MeshBasicMaterial();
const spots = [0, 50].map((x) => ({ at: [x, 0, 0] as [number, number, number], turn: 0, pitch: 0, sign }));
const createBuses = (hasExtras: boolean) =>
  new StandingBuses(
    {
      front: modelOf(['body', 'glass', 'lamp', 'extras']),
      tail: modelOf(['body', 'glass', 'lamp']),
    },
    { hasExtras, near: 70 },
  );

test('two buses need no more meshes than one, apart from their displays', () => {
  const standing = createBuses(true);
  const [one, two] = [spots.slice(0, 1), spots].map(
    (some) => standing.create(some).levels[0]?.object.children ?? [],
  );
  // Two parts with lacquer, glass and lamps, the bellows and one display for each bus
  expect([one?.length, two?.length]).toEqual([8, 9]);
  expect(two?.filter((mesh) => mesh instanceof InstancedMesh).map(({ count }) => count)).toEqual([
    2, 2, 2, 2, 2, 2, 22,
  ]);
});

test('the full form is shown near every bus, its shapes outlive the tile', () => {
  const lod = createBuses(true).create(spots);
  expect(lod.position.x).toBe(25);
  expect(lod.levels.map(({ distance }) => distance)).toEqual([0, 95]);
  for (const { object } of lod.levels)
    for (const mesh of object.children) expect(mesh.userData.shared).toBe(true);
});

test('a phone leaves the passengers out', () => {
  const verticesOf = (hasExtras: boolean) =>
    (
      createBuses(hasExtras).create(spots).levels[0]?.object.children[0] as Mesh<BoxGeometry>
    ).geometry.getAttribute('position').count;
  expect(verticesOf(true) - verticesOf(false)).toBe(24);
});

test('the current collectors are there in both forms', () => {
  const verticesOf = (hasPoles: boolean) => {
    const front = modelOf(['body']);
    const poles = new Mesh(new BoxGeometry());
    poles.name = 'poles';
    if (hasPoles) front.add(poles);
    const standing = new StandingBuses({ front, tail: modelOf(['body']) }, { hasExtras: false, near: 70 });
    return standing
      .create(spots)
      .levels.map(
        ({ object }) => (object.children[0] as Mesh<BoxGeometry>).geometry.getAttribute('position').count,
      );
  };
  expect(verticesOf(true)).toEqual(verticesOf(false).map((count) => count + 24));
});

test('every waiting bus has its own seats, on a phone only for the driver', () => {
  const seatsWith = (hasExtras: boolean) => {
    const front = modelOf(['body']);
    for (const name of ['driver', 'seat-0']) {
      const seat = new Group();
      seat.name = name;
      seat.position.z = -2;
      front.getObjectByName('near')?.add(seat);
    }
    const standing = new StandingBuses({ front, tail: modelOf(['body']) }, { hasExtras, near: 70 });
    const seats = standing.create(spots).levels[0]?.object.children.filter(({ name }) => name) ?? [];
    return seats.map(({ name, position }) => [name, position.x, Math.round(position.z * 10) / 10]);
  };
  // The middle of the front part lies 4.4 m before the middle of the bus
  expect(seatsWith(true)).toEqual([
    ['driver', -25, -6.4],
    ['seat-0', -25, -6.4],
    ['driver', 25, -6.4],
    ['seat-0', 25, -6.4],
  ]);
  expect(seatsWith(false).map(([name]) => name)).toEqual(['driver', 'driver']);
});
