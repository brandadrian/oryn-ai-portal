import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/posters.json';
import { schemas } from '../../src/content/schemas';
import { posterArea } from '../../src/world/building-kit/poster-pictures';

const schema = schemas.posters;
const sample = schema.parse(content);
const [first] = sample.posters;
if (!first) throw new Error('No poster');

const problemsOf = (changed: object): string[] =>
  schema.safeParse({ ...sample, ...changed }).error?.issues.map(({ message }) => message) ?? [];

describe('posters', () => {
  test('at least twelve different ones hang in the city', () => {
    const hanging = new Set(
      [...sample.columns, ...sample.panels].flatMap(({ posters }): string[] => [...posters]),
    );
    expect(hanging.size).toBeGreaterThanOrEqual(12);
    expect(new Set(sample.posters.map(({ title }) => title)).size).toBe(sample.posters.length);
  });

  test('a new poster and a new column need only content', () => {
    const added = { ...first, id: 'new' };
    expect(
      problemsOf({
        posters: [...sample.posters, added],
        columns: [...sample.columns, { at: [1, 2], posters: ['new', 'new', first.id] }],
      }),
    ).toEqual([]);
  });

  test('names an unknown poster, a double one and a broken picture', () => {
    expect(problemsOf({ panels: [{ at: [0, 0, 0], posters: ['nobody', first.id] }] })).toEqual([
      'names the unknown poster nobody',
    ]);
    expect(problemsOf({ posters: [...sample.posters, first] })).toEqual([`${first.id} exists twice`]);
    const broken = { ...first, id: 'broken', shapes: [{ path: 'url(x)', color: '#000000' }] };
    expect(problemsOf({ posters: [...sample.posters, broken] })).toHaveLength(1);
  });

  test('every poster has its own place in the common picture', () => {
    expect(posterArea(1, 3)).toEqual([1 / 3, 0, 2 / 3, 1]);
    const areas = Array.from({ length: 12 }, (_, i) => posterArea(i, 12).map((edge) => edge.toFixed(3)));
    expect(areas[0]).toEqual(['0.000', '0.667', '0.250', '1.000']);
    expect(new Set(areas.map(String)).size).toBe(12);
    expect(areas[11]).toEqual(['0.750', '0.000', '1.000', '0.333']);
  });
});
