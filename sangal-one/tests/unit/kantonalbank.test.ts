import { readFileSync } from 'node:fs';
import { BoxGeometry, MeshStandardMaterial } from 'three';
import { describe, expect, it, test } from 'vitest';
import content from '../../src/content/2027/kantonalbank.json' with { type: 'json' };
import { kantonalbank } from '../../src/content/schemas/kantonalbank';
import { createRandomFor } from '../../src/shared/random';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { sidesOf } from '../../src/world/building-kit/masonry/outline';
import type { BankDrawing, BankMaterials } from '../../src/world/places/kantonalbank/bank-drawing';
import { drawBank } from '../../src/world/places/kantonalbank/kantonalbank';
import { readColors } from '../../src/world/places/kantonalbank/materials';
import type { SurveyedTown } from '../../src/world/places/kantonalbank/roof';

const place = kantonalbank.parse(content);
const TRIANGLES_PER_BOX = 10;
const GROUND = 1.5;

function readTown(): SurveyedTown {
  const folder = 'public/data/2027';
  const city = JSON.parse(readFileSync(`${folder}/city.json`, 'utf8')) as SurveyedTown;
  const shapes = new Int16Array(new Uint8Array(readFileSync(`${folder}/buildings.bin`)).buffer);
  return { houses: city.houses, roofs: city.roofs, shapes };
}

const createMaterials = (): BankMaterials => ({
  concrete: new MeshStandardMaterial(),
  spandrel: new MeshStandardMaterial(),
  soffit: new MeshStandardMaterial(),
  cladding: new MeshStandardMaterial(),
  roof: new MeshStandardMaterial(),
  hallGlass: new MeshStandardMaterial(),
  letters: new MeshStandardMaterial(),
  letterEdges: new MeshStandardMaterial(),
});

function draw(): BankDrawing {
  const bank: BankDrawing = {
    main: new CityBatch(new BoxGeometry(), 'main'),
    near: new CityBatch(new BoxGeometry(), 'near'),
    materials: createMaterials(),
    colors: readColors(place),
    content: place,
    groundAt: () => GROUND,
    random: createRandomFor(place.houseId),
  };
  drawBank(bank, readTown());
  return bank;
}

function trianglesOf(batch: CityBatch): number {
  const faces = [...batch.faces.values()].reduce((sum, [positions]) => sum + positions.length / 9, 0);
  const parts = [...batch.parts.values()].reduce((sum, { copies }) => sum + copies.length, 0);
  return faces + parts * TRIANGLES_PER_BOX;
}

describe('an outline with corners', () => {
  // The street is in the south, then in the east
  const [south, east] = sidesOf(
    [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 10, z: -10 },
    ],
    0,
  );

  it('lets the faces of two sides meet, before and behind the wall', () => {
    for (const out of [0.5, -1.5]) {
      const [end, start] = [
        south?.surface.at(south.reach(out)[1], 0, out),
        east?.surface.at(east.reach(out)[0], 0, out),
      ];
      expect(end?.[0]).toBeCloseTo(10 + out);
      expect(end?.[2]).toBeCloseTo(out);
      expect(start?.[0]).toBeCloseTo(10 + out);
      expect(start?.[2]).toBeCloseTo(out);
    }
  });

  it('ends straight where the line ends', () => {
    expect(south?.reach(0.5)[0]).toBeCloseTo(0);
  });
});

describe('the headquarters', () => {
  const bank = draw();

  it('has five rows of windows above the ground floor', () => {
    const heights = [...bank.main.parts.values()]
      .filter(({ kind }) => kind === 'pane')
      .flatMap(({ copies }) => copies.map(([pose]) => pose.elements[13] ?? 0));
    expect(new Set(heights.map((up) => up.toFixed(2))).size).toBe(5);
    expect(heights.length % 5).toBe(0);
    expect(heights.length).toBeGreaterThan(500);
  });

  it('leaves the ground floor to the glass, no measured wall stands in front of it', () => {
    const [positions = []] = bank.main.faces.get(bank.materials.cladding) ?? [];
    expect(positions.length).toBeGreaterThan(0);
    expect(Math.min(...positions.filter((_, i) => i % 3 === 1))).toBeGreaterThan(19);
  });

  it('shows its name above both entrances', () => {
    const [positions = []] = bank.main.faces.get(bank.materials.letters) ?? [];
    expect(positions.length / 18).toBe(2);
    expect(place.lettering.text).toBe('Kantonalbank');
  });

  it('looks the same after every load', () => {
    const again = draw();
    expect(trianglesOf(again.main)).toBe(trianglesOf(bank.main));
  });

  it('is light enough for a phone', () => {
    expect(trianglesOf(bank.main)).toBeLessThan(26000);
    expect(trianglesOf(bank.near)).toBeLessThan(8000);
  });
});

test('an entrance on a missing side is reported', () => {
  const entrances = [{ line: 'West', side: 30, along: 1, width: 1 }];
  const { error } = kantonalbank.safeParse({ ...content, entrances });
  expect(error?.issues[0]?.message).toBe('has an entrance on a side that does not exist');
});
