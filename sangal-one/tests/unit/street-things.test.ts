import { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/street-things.json';
import { streetThings, type StreetThingsContent } from '../../src/content/schemas/street-things';
import { drawStreetThings, groupByLook } from '../../src/world/city/furniture/street-things';

const { source, things } = streetThings.parse(content);
// Signs paint their board on a canvas, which only a browser has
const withoutSigns: StreetThingsContent = {
  source,
  things: things.filter(({ kind }) => kind !== 'stop-sign'),
};

const ignore = (): undefined => undefined;

describe('small things on the streets', () => {
  it('draws all things that look the same as one mesh', () => {
    const group = drawStreetThings(withoutSigns, { groundAt: () => 2, addObstacle: ignore }, () => '#000000');
    const meshes = group.children.filter((child) => child instanceof InstancedMesh);
    expect(meshes).toHaveLength(group.children.length);
    expect(meshes.length).toBeLessThanOrEqual(5);
    expect(meshes.reduce((sum, mesh) => sum + mesh.count, 0)).toBe(withoutSigns.things.length);
  });

  it('keeps the player out of every thing', () => {
    const blocked: [number, number][] = [];
    drawStreetThings(
      withoutSigns,
      { groundAt: () => 0, addObstacle: ({ x, z }) => blocked.push([x, z]) },
      () => '#000000',
    );
    expect(blocked).toEqual(withoutSigns.things.map(({ at }) => at));
  });

  it('has no two things on the same spot', () => {
    for (const [i, { at }] of things.entries())
      for (const other of things.slice(i + 1))
        expect(Math.hypot(at[0] - other.at[0], at[1] - other.at[1])).toBeGreaterThan(0.5);
  });

  it('refuses an unknown kind', () => {
    const wrong = { source, things: [{ kind: 'statue', at: [0, 0], from: 'game' }] };
    expect(streetThings.safeParse(wrong).success).toBe(false);
  });

  it('groups by look in the order of the first appearance', () => {
    expect(groupByLook(['b', 'a', 'b'], (letter) => letter)).toEqual([['b', 'b'], ['a']]);
  });
});
