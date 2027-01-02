import { Matrix4, MeshBasicMaterial, BoxGeometry } from 'three';
import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/doener.json';
import voices from '../../src/content/2027/voices.json';
import { schemas } from '../../src/content/schemas';
import { cutOpening } from '../../src/domain/city/wall-opening';
import { ShopHost, type ShopVisit } from '../../src/domain/people/shop-host';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { openFront } from '../../src/world/places/doener/front';
import { FURNITURE, OPENING, ROOM, ShopPlace } from '../../src/world/places/doener/layout';

const shop = schemas.doener.parse(content);
const place = new ShopPlace(shop);
const STEP = 0.1;

const areaOf = ([
  [ax = 0, ay = 0] = [],
  [bx = 0, by = 0] = [],
  [cx = 0, cy = 0] = [],
]: readonly (readonly number[])[]) => Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;

describe('opening in a wall', () => {
  const opening = { left: 1, right: 3, bottom: 0, top: 2 };
  const wall = [
    [
      [0, 0, 0],
      [10, 0, 1],
      [10, 5, 1],
    ],
    [
      [0, 0, 0],
      [10, 5, 1],
      [0, 5, 0],
    ],
  ];
  const pieces = wall.flatMap((triangle) => cutOpening(triangle, opening));

  test('leaves the rest of the wall', () => {
    expect(pieces.reduce((sum, piece) => sum + areaOf(piece), 0)).toBeCloseTo(50 - 4);
  });

  test('leaves nothing inside the opening', () => {
    for (const piece of pieces) {
      const [x, y] = [0, 1].map((axis) => piece.reduce((sum, corner) => sum + (corner[axis] ?? 0), 0) / 3);
      const isInside = (x ?? 0) > 1 && (x ?? 0) < 3 && (y ?? 0) < 2;
      expect(isInside && areaOf(piece) > 1e-9).toBe(false);
    }
  });

  test('keeps the picture in its place', () => {
    for (const [along = 0, , across = 0] of pieces.flat()) expect(across).toBeCloseTo(along / 10);
  });
});

test('only the front of the shop is opened', () => {
  const batch = new CityBatch(new BoxGeometry());
  const material = new MeshBasicMaterial();
  const { base } = shop.front;
  const wallAt = (from: number, to: number, depth: number) => {
    const corner = (along: number, up: number) => place.at(along, depth, base - shop.floor + up);
    batch.quad(material, [corner(from, 0), corner(to, 0), corner(to, 3), corner(from, 3)]);
  };
  wallAt(1, 2, 0);
  wallAt(8, 9, 0);
  wallAt(1, 2, 5);
  const copyAt = (along: number) => new Matrix4().setPosition(...place.at(along, 0, 1));
  batch.parts.set('part', {
    kind: 'part',
    cell: '',
    copies: [
      [copyAt(2), 0],
      [copyAt(9), 0],
    ],
  });
  openFront(batch, place, base);
  expect(batch.faces.get(material)?.[0]).toHaveLength(2 * 18);
  expect(batch.faces.get(material)?.[1]).toHaveLength(2 * 12);
  expect(batch.parts.get('part')?.copies).toHaveLength(1);
});

test('the way from the door along the counter to the back is free', () => {
  const isFree = (along: number, depth: number) =>
    !FURNITURE.some(
      ({ along: [left, right], depth: [near, far] }) =>
        along > left && along < right && depth > near && depth < far,
    );
  for (let depth = ROOM.front; depth < 7.3; depth += 0.1)
    for (const along of [2.4, 2.75, 3.1]) expect(isFree(along, depth)).toBe(true);
  expect(place.isInside(place.pointAt(2.75, 5))).toBe(true);
  expect(place.isInside(place.pointAt(2.75, -1))).toBe(false);
  expect(OPENING.right).toBeGreaterThan(ROOM.right);
});

describe('the man behind the counter', () => {
  const lines = ['Hoi Chef!', 'Sali Chef!'];
  const visit = (over: Partial<ShopVisit>[], greetings = lines) => {
    const said: string[] = [];
    const host = new ShopHost(greetings, (line) => said.push(line));
    for (const part of over)
      for (let i = 0; i < 20; i++)
        host.update(STEP, { isInside: false, distance: 20, canSpeak: true, ...part });
    return said;
  };
  const inside = { isInside: true, distance: 3 };

  test('greets once per visit', () => {
    expect(visit([inside, { distance: 2 }, inside])).toEqual(['Hoi Chef!']);
  });

  test('uses the next greeting for the next visit', () => {
    expect(visit([inside, {}, inside, {}, inside])).toEqual(['Hoi Chef!', 'Sali Chef!', 'Hoi Chef!']);
  });

  test('waits while somebody else speaks', () => {
    expect(visit([{ ...inside, canSpeak: false }])).toEqual([]);
    expect(visit([{ ...inside, canSpeak: false }, inside])).toEqual(['Hoi Chef!']);
  });

  test('says «Chef» in every greeting and has a voice for it', () => {
    for (const line of shop.host.greetings) {
      expect(line).toContain('Chef');
      expect(Object.keys(voices)).toContain(line);
    }
  });
});
