import { Box3, InstancedMesh, PerspectiveCamera, Vector3, type LOD } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/street-things.json';
import { streetThings, type StreetThing } from '../../src/content/schemas/street-things';
import { faceRoads, thingsByTile, turnToRoad } from '../../src/domain/city/street-things';
import { drawStreetThings, groupByLook } from '../../src/world/city/furniture/street-things';

const { source, things } = streetThings.parse(content);
// Signs paint their board on a canvas, which only a browser has
const withoutSigns = things.filter(({ kind }) => kind !== 'stop-sign');
const manual = things.filter(({ from }) => from === 'game');

const ignore = (): undefined => undefined;

describe('small things on the streets', () => {
  it('draws all things that look the same and stand close together as one mesh', () => {
    const group = drawStreetThings(withoutSigns, { groundAt: () => 2, addObstacle: ignore }, () => '#000000');
    const meshes: InstancedMesh[] = [];
    group.traverse((child) => {
      if (child instanceof InstancedMesh) meshes.push(child as InstancedMesh);
    });
    expect(meshes.length).toBeLessThan(withoutSigns.length / 2);
    expect(meshes.reduce((sum, mesh) => sum + mesh.count, 0)).toBe(withoutSigns.length);
  });

  it('keeps the player out of every thing', () => {
    const blocked: [number, number][] = [];
    drawStreetThings(
      withoutSigns,
      { groundAt: () => 0, addObstacle: ({ x, z }) => blocked.push([x, z]) },
      () => '#000000',
    );
    expect(blocked).toEqual(withoutSigns.map(({ at }) => at));
  });

  it('has no two things on the same spot', () => {
    const spots = new Set(things.map(({ kind, at }) => `${kind} ${at.join()}`));
    expect(spots.size).toBe(things.length);
    expect(manual.length).toBeGreaterThan(0);
  });

  it('finds the things of a tile', () => {
    const tiles = thingsByTile(things, (x, z) => `${Math.floor(x / 200)},${Math.floor(z / 200)}`);
    expect([...tiles.values()].flat()).toHaveLength(things.length);
  });

  it('turns a bench without a direction towards the nearest road', () => {
    expect(turnToRoad([0, 0], [[-5, 10, 5, 10]])).toBeCloseTo(0);
    expect(turnToRoad([0, 0], [[3, -5, 3, 5]])).toBeCloseTo(Math.PI / 2);
    const bench: StreetThing = { kind: 'bench', at: [0, 0], from: 'osm', material: 'wood', backrest: true };
    expect(faceRoads([bench], [[3, -5, 3, 5]])[0]?.turn).toBeCloseTo(Math.PI / 2);
    expect(faceRoads([{ ...bench, turn: 1 }], [[3, -5, 3, 5]])[0]?.turn).toBe(1);
  });

  it('refuses an unknown kind', () => {
    const wrong = { source, things: [{ kind: 'statue', at: [0, 0], from: 'game' }] };
    expect(streetThings.safeParse(wrong).success).toBe(false);
  });

  it('groups by look in the order of the first appearance', () => {
    expect(groupByLook(['b', 'a', 'b'], (letter) => letter)).toEqual([['b', 'b'], ['a']]);
  });
});

describe('small things far away', () => {
  it('hides the things of a square when the camera is far away', () => {
    const bench: StreetThing = { kind: 'bench', at: [30, 40], from: 'osm', material: 'wood', backrest: true };
    const group = drawStreetThings([bench], { groundAt: () => 2, addObstacle: ignore }, () => '#000000');
    const square = group.children[0] as LOD;
    const camera = new PerspectiveCamera();
    const isShownFrom = (x: number): boolean => {
      camera.position.set(x, 2, 40);
      camera.updateMatrixWorld();
      group.updateMatrixWorld();
      square.update(camera);
      return Boolean(square.levels[0]?.object.visible);
    };
    expect(isShownFrom(40)).toBe(true);
    expect(isShownFrom(500)).toBe(false);
    const bodies = new Box3().setFromObject(square).getCenter(new Vector3());
    expect(bodies.x).toBeCloseTo(30, 0);
    expect(bodies.z).toBeCloseTo(40, 0);
  });
});
