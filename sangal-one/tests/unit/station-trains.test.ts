import { BoxGeometry, Group, LOD, Mesh, MeshStandardMaterial, Texture } from 'three';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import models from '../../src/content/2027/models.json';
import station from '../../src/content/2027/station.json';
import { TrackGrid } from '../../src/world/places/station/track-grid';
import { createRailCar } from '../../src/world/vehicles/station-train';

const { trains, platform, islands, tiles, axes } = station;
const grid = new TrackGrid(
  { origin: [axes.origin[0] ?? 0, axes.origin[1] ?? 0], along: [axes.along[0] ?? 0, axes.along[1] ?? 0] },
  [],
);
const lengthOf = (cars: { length: number }[]) => cars.reduce((sum, { length }) => sum + length, 0);

test('SBB, SOB and Thurbo stand at three tracks, as long as the real trains', () => {
  expect(trains.map(({ cars }) => Math.round(lengthOf(cars)))).toEqual([201, 150, 54]);
  expect(new Set(trains.map(({ across }) => across)).size).toBe(3);
});

test('every car has its model, and the cabs look outwards', () => {
  const looks = new Set(models.looks.map(({ id }) => id));
  for (const { cars } of trains) {
    for (const { look } of cars) expect(looks).toContain(look);
    const turned = cars.map((car) => ('isTurned' in car ? car.isTurned : false));
    expect([turned[0], turned.at(-1)]).toEqual([true, false]);
  }
});

test('every car stands on a tile that draws trains', () => {
  const { origin, tile } = JSON.parse(readFileSync('public/data/2027/tiles/index.json', 'utf8')) as {
    origin: [number, number];
    tile: number;
  };
  for (const { from, across, cars } of trains) {
    let along = from;
    for (const { length } of cars) {
      const [x, z] = grid.spot(along + length / 2, across);
      const key = `${Math.floor((x - origin[0]) / tile)},${Math.floor((z - origin[1]) / tile)}`;
      expect((tiles as Record<string, { parts: string[] } | undefined>)[key]?.parts).toContain('trains');
      along += length;
    }
  }
});

test('no train reaches over the edge of a platform', () => {
  // The edges jut out a little over the wall
  const edges = [platform.across + 0.12, ...islands.flatMap(({ near, far }) => [near - 0.12, far + 0.12])];
  for (const { across, width } of trains)
    for (const edge of edges) expect(Math.abs(edge - across)).toBeGreaterThan(width / 2);
});

test('the full car is shown close by, without people and pantograph where they are not wanted', () => {
  const painted = new MeshStandardMaterial({ map: new Texture() });
  const model = new Group();
  for (const [form, names] of [
    ['near', ['body', 'glass', 'people', 'driver', 'pantograph']],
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
  const car = createRailCar(model, { near: 30, hasPeople: false, hasPantograph: true });
  expect(car).toBeInstanceOf(LOD);
  expect(car.levels.map(({ distance }) => distance)).toEqual([0, 30]);
  expect(car.getObjectByName('people')).toBeUndefined();
  // On a phone only the driver is on board
  expect(car.getObjectByName('driver')).toBeDefined();
  expect(car.getObjectByName('pantograph')).toBeDefined();
  expect(((car.getObjectByName('glass') as Mesh).material as MeshStandardMaterial).transparent).toBe(true);
});
