import { readFileSync } from 'node:fs';
import { BoxGeometry, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/lounge.json' with { type: 'json' };
import { lounge } from '../../src/content/schemas/lounge';
import type { TileContent } from '../../src/domain/city/tile';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { drawBuildings } from '../../src/world/places/lounge/buildings';
import type { BankLetters } from '../../src/world/places/lounge/markings';
import type { LoungeSite } from '../../src/world/places/lounge/site';
import type { MeasuredCity } from '../../src/world/places/measured-walls';

const place = lounge.parse(content);
const FOLDER = 'public/data/2027';
const HEIGHT_BYTES = 41 * 41 * 2;
const TRIANGLES_PER_BOX = 10;

function readTile() {
  const file = readFileSync(`${FOLDER}/tiles/t${place.tile.replace(',', '_')}.tile`);
  const start = 4 + file.readUInt32LE(0);
  const { houses } = JSON.parse(file.toString('utf8', 4, start)) as TileContent;
  const shapes = new Int16Array(new Uint8Array(file.subarray(start + HEIGHT_BYTES)).buffer);
  return { houses, shapes, cx: -245, cz: 285 };
}

const material = () => new MeshStandardMaterial();
const materials = {
  slats: material(),
  clinker: material(),
  perforatedClinker: material(),
  concrete: material(),
  flatRoof: material(),
  letters: material(),
  upright: material(),
};

function draw() {
  const main = new CityBatch(new BoxGeometry(), 'main');
  const near = new CityBatch(new BoxGeometry(), 'near');
  const city = JSON.parse(readFileSync(`${FOLDER}/city.json`, 'utf8')) as MeasuredCity;
  const site = { batch: main, near, tile: readTile(), place, surroundings: { city }, surfaces: materials };
  const letters = {
    get: (_: string, isUpright = false) => (isUpright ? materials.upright : materials.letters),
  };
  drawBuildings(site as unknown as LoungeSite, letters as unknown as BankLetters);
  const colors = {
    slats: '#c3c8c6',
    clinker: '#4a4644',
    perforatedClinker: '#302d2c',
    concrete: '#b3aea7',
    flatRoof: '#8d8c87',
  };
  return { main, near, materials, content: { colors } };
}

const facesOf = (batch: CityBatch, key: keyof typeof materials): number[] =>
  batch.faces.get(materials[key])?.[0] ?? [];

function trianglesOf(batch: CityBatch): number {
  const faces = [...batch.faces.values()].reduce((sum, [positions]) => sum + positions.length / 9, 0);
  const parts = [...batch.parts.values()].reduce((sum, { copies }) => sum + copies.length, 0);
  return faces + parts * TRIANGLES_PER_BOX;
}

describe('the houses of Raiffeisen', () => {
  const { main, near } = draw();

  it('have glass that lies behind the wall, no measured wall covers it', () => {
    // The front of number 8 to the square runs from -236.8, 324.2 to the south-west
    const [x, z, toX, toZ] = [-236.82, 324.25, -253.95, 336.4];
    const length = Math.hypot(toX - x, toZ - z);
    const [dx, dz] = [(toX - x) / length, (toZ - z) / length];
    const distances: number[] = [];
    for (const { kind, copies } of main.parts.values())
      for (const [{ elements }] of kind === 'pane' ? copies : []) {
        const [px = 0, py = 0, pz = 0] = elements.slice(12, 15);
        const along = (px - x) * dx + (pz - z) * dz;
        // Towards the square is north-west
        const out = (px - x) * dz - (pz - z) * dx;
        if (along > 0.5 && along < length - 0.5 && Math.abs(out) < 1.5 && py < 27)
          distances.push(Math.abs(out));
      }
    expect(distances.length).toBeGreaterThan(30);
    expect(Math.min(...distances)).toBeGreaterThan(0.4);
  });

  it('show their name as plain text at every entrance', () => {
    expect(place.buildings.bankSign).toBe('RAIFFEISEN');
    // Level at both houses on the tile. Upright at the metal house, at number 8 and at the portal.
    expect(facesOf(main, 'letters').length / 18).toBeGreaterThanOrEqual(2);
    expect(facesOf(main, 'upright').length / 18).toBe(3);
  });

  it('let light through the bricks between two windows', () => {
    expect(facesOf(near, 'perforatedClinker').length).toBeGreaterThan(0);
  });

  it('look the same after every load', () => {
    expect(trianglesOf(draw().main)).toBe(trianglesOf(main));
  });

  it('are light enough for a phone', () => {
    expect(trianglesOf(main)).toBeLessThan(36000);
    expect(trianglesOf(near)).toBeLessThan(32000);
  });
});
