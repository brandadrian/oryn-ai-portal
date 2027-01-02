import { readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { cornersOf } from './model-file';

const FOLDER = 'public/assets/models';
/** FR-089, point 5 */
const MOST_BYTES = 8_000_000;

const files = readdirSync(FOLDER, { recursive: true, encoding: 'utf8' })
  .map((name) => `${FOLDER}/${name}`)
  .filter((path) => statSync(path).isFile());

test('all models and pictures together are at most 8 MB', () => {
  const sum = files.reduce((bytes, path) => bytes + statSync(path).size, 0);
  expect(sum).toBeGreaterThan(0);
  expect(sum).toBeLessThanOrEqual(MOST_BYTES);
});

test('the shapes of vehicles and people are packed, see tools/models/pack.py', () => {
  const plain = files
    .filter((path) => /\/(bus|car|people|train)\/.*\.glb$/.test(path))
    .filter((path) => !readFileSync(path).includes('EXT_meshopt_compression'));
  expect(plain).toEqual([]);
});

test('a packed bus keeps its size and its places in the picture', async () => {
  const corners = await cornersOf('assets/models/2027/bus/post.glb', 'far-body');
  const lengths = corners.map(({ z }) => z);
  expect(Math.max(...lengths) - Math.min(...lengths)).toBeCloseTo(12, 1);
  for (const { v } of corners) expect(v >= 0 && v <= 1).toBe(true);
  expect(new Set(corners.map((corner) => corner.v)).size).toBeGreaterThan(10);
});
