import { readFileSync } from 'node:fs';
import { BoxGeometry, Float32BufferAttribute, MeshStandardMaterial, Triangle, type Material } from 'three';
import { describe, expect, it, test } from 'vitest';
import content from '../../src/content/2027/tibits.json' with { type: 'json' };
import { tibits } from '../../src/content/schemas/tibits';
import type { TileContent } from '../../src/domain/city/tile';
import { createRandomFor } from '../../src/shared/random';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import type { HouseDrawing, TibitsMaterials } from '../../src/world/places/tibits/house-drawing';
import { Mason } from '../../src/world/building-kit/masonry/mason';
import { readColors } from '../../src/world/places/tibits/materials';
import type { SurveyedTile } from '../../src/world/places/tibits/surveyed-shell';
import { drawHouse } from '../../src/world/places/tibits/tibits';
import { FlatSurface, RoundSurface } from '../../src/world/building-kit/masonry/wall-surface';

const place = tibits.parse(content);
const TILE_CENTRE = { cx: -445, cz: 85 };
const HEIGHT_BYTES = 41 * 41 * 2;
const TRIANGLES_PER_BOX = 12;

function readTile(): SurveyedTile {
  const file = readFileSync(`public/data/2027/tiles/t${place.tile.replace(',', '_')}.tile`);
  const start = 4 + file.readUInt32LE(0);
  const { houses } = JSON.parse(file.toString('utf8', 4, start)) as TileContent;
  const shapes = new Int16Array(new Uint8Array(file.subarray(start + HEIGHT_BYTES)).buffer);
  return { houses, shapes, ...TILE_CENTRE };
}

const createMaterials = (): TibitsMaterials => ({
  stone: new MeshStandardMaterial(),
  relief: new MeshStandardMaterial(),
  tiles: new MeshStandardMaterial(),
  metal: new MeshStandardMaterial(),
  awning: new MeshStandardMaterial(),
  hallGlass: new MeshStandardMaterial(),
  frontLetters: new MeshStandardMaterial(),
  towerLetters: new MeshStandardMaterial(),
  entranceLetters: new MeshStandardMaterial(),
});

function draw(): HouseDrawing {
  const drawing: HouseDrawing = {
    main: new CityBatch(new BoxGeometry(), 'main'),
    near: new CityBatch(new BoxGeometry(), 'near'),
    materials: createMaterials(),
    colors: readColors(place),
    content: place,
    random: createRandomFor(place.houseId),
  };
  drawHouse(drawing, readTile());
  return drawing;
}

const facesOf = (batch: CityBatch, material: Material): number[] => batch.faces.get(material)?.[0] ?? [];
const countOf = (batch: CityBatch, kind: string): number =>
  [...batch.parts.values()]
    .filter((part) => part.kind === kind)
    .reduce((sum, part) => sum + part.copies.length, 0);

function trianglesOf(batch: CityBatch): number {
  const faces = [...batch.faces.values()].reduce((sum, [positions]) => sum + positions.length / 9, 0);
  const parts = [...batch.parts.values()].reduce((sum, { copies }) => sum + copies.length, 0);
  return faces + parts * TRIANGLES_PER_BOX;
}

describe('the front', () => {
  const stone = new MeshStandardMaterial();

  it('leaves its openings free', () => {
    const batch = new CityBatch(new BoxGeometry());
    const mason = new Mason(batch, new FlatSurface({ x: 0, z: 0 }, { x: 10, z: 0 }, 0), stone);
    mason.wall([0, 10], [0, 5], [{ along: [4, 6], up: [1, 3], depth: 0.5 }]);
    const faces = facesOf(batch, stone);
    const corners = new Triangle();
    let area = 0;
    for (let i = 0; i < faces.length; i += 9) {
      corners.setFromAttributeAndIndices(new Float32BufferAttribute(faces, 3), i / 3, i / 3 + 1, i / 3 + 2);
      if (corners.a.z === 0 && corners.b.z === 0 && corners.c.z === 0) area += corners.getArea();
    }
    expect(area).toBeCloseTo(10 * 5 - 2 * 2);
    // The reveals go into the house, away from the street in the south
    expect(Math.min(...faces.filter((_, i) => i % 3 === 2))).toBe(-0.5);
  });

  it('places boxes by their front', () => {
    const batch = new CityBatch(new BoxGeometry());
    new Mason(batch, new FlatSurface({ x: 0, z: 0 }, { x: 10, z: 0 }, 0), stone).part(
      'part',
      [5, 1, 1.1],
      [0.1, 0.95, 0.95],
      0,
    );
    const [board] = [...batch.parts.values()].flatMap(({ copies }) => copies.map(([pose]) => pose));
    // From 0.15 to 1.1 metres before the wall
    expect(board?.elements[14]).toBeCloseTo(0.625);
  });

  it('runs to the right as seen from the street', () => {
    const east = new RoundSurface({ centre: { x: 0, z: 0 }, radius: 5, facing: Math.PI / 2, sweep: 2 }, 1);
    const [x, y, z] = east.at(0, 2, 1);
    expect([x, y, z].map((value) => Math.round(value * 1000) / 1000)).toEqual([6, 3, 0]);
    // Whoever looks west at the tower has the north on the right
    expect(east.at(1, 0, 0)[2]).toBeLessThan(0);
    expect(east.ends).toEqual([-5, 5]);
  });
});

describe('the house', () => {
  const drawing = draw();

  it('has all windows of the photos', () => {
    const { main } = drawing;
    const onFronts = place.fronts.reduce(
      (sum, { bays, stairs }) => sum + bays.length * 6 + (stairs ? 9 : 0),
      0,
    );
    const dormers = place.fronts.reduce((sum, { bays, stairs }) => sum + bays.length + (stairs ? 1 : 0), 0);
    const onTower = 3 * 2 * 2;
    expect(countOf(main, 'pane') + countOf(main, 'curtain')).toBe(onFronts + onTower + dormers);
  });

  it('writes its names as plain text', () => {
    const { main, materials } = drawing;
    for (const letters of [materials.frontLetters, materials.towerLetters, materials.entranceLetters])
      expect(facesOf(main, letters).length).toBeGreaterThan(0);
    expect(place.lettering.entrance.text).toBe('tibits');
  });

  it('stays inside its plot and below its surveyed top', () => {
    const positions = facesOf(drawing.main, drawing.materials.stone);
    const along = (axis: number): number[] => positions.filter((_, i) => i % 3 === axis);
    const isBetween = (values: number[], low: number, high: number): boolean =>
      values.every((value) => value > low && value < high);
    expect(isBetween(along(0), -459, -427.5)).toBe(true);
    expect(isBetween(along(1), -5, 25)).toBe(true);
    expect(isBetween(along(2), 164, 193)).toBe(true);
  });

  it('looks the same after every load', () => {
    expect(facesOf(draw().main, drawing.materials.stone)).toEqual([]);
    const again = draw();
    expect(countOf(again.main, 'trim')).toBe(countOf(drawing.main, 'trim'));
    expect(countOf(again.main, 'curtain')).toBe(countOf(drawing.main, 'curtain'));
  });

  it('is light enough for a phone', () => {
    const main = trianglesOf(drawing.main);
    const near = trianglesOf(drawing.near);
    expect(main).toBeLessThan(15000);
    expect(near).toBeLessThan(15000);
  });
});

test('a window beyond the end of its front is reported', () => {
  const [front] = content.fronts;
  const { error } = tibits.safeParse({ ...content, fronts: [{ ...front, bays: [3, 40] }] });
  expect(error?.issues[0]?.message).toBe('has windows beyond its right end');
});
