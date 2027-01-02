import { Matrix4, MeshBasicMaterial, BoxGeometry } from 'three';
import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/doener.json';
import voices from '../../src/content/2027/voices.json';
import { schemas } from '../../src/content/schemas';
import { cutOpening } from '../../src/domain/city/wall-opening';
import { CUTTING_SECONDS, DoenerOrder } from '../../src/domain/people/doener-order';
import { ShopHost, type HostLines, type ShopVisit } from '../../src/domain/people/shop-host';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { createHeldDoener, heightAfterBites } from '../../src/world/people/doener-snack';
import { createPartShapes, createPartsBuilder } from '../../src/world/people/figure-builder';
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

const LINES = {
  greetings: ['Hoi Chef!', 'Sali Chef!'],
  questions: ['Was dörfs si, Chef?'],
  working: ['Füf Sekunde, Chef!'],
  handing: ['Bitte sehr, Chef!', 'En Guete, Chef!'],
  goodbyes: ['Tschau Chef!', "Mach's guet, Chef!"],
};

describe('the man behind the counter', () => {
  const visit = (over: Partial<ShopVisit>[], lines: HostLines = { ...LINES, goodbyes: [] }) => {
    const said: string[] = [];
    const host = new ShopHost(lines, (line) => said.push(line));
    for (const part of over)
      for (let i = 0; i < 50; i++)
        host.update(STEP, { isInside: false, isAtCounter: false, distance: 20, canSpeak: true, ...part });
    return said;
  };
  const inside = { isInside: true, distance: 3 };
  const atDoor = { distance: 2 };

  test('greets once per visit', () => {
    expect(visit([inside, atDoor, inside])).toEqual(['Hoi Chef!']);
  });

  test('uses the next greeting for the next visit', () => {
    expect(visit([inside, {}, inside, {}, inside])).toEqual(['Hoi Chef!', 'Sali Chef!', 'Hoi Chef!']);
  });

  test('waits while somebody else speaks', () => {
    expect(visit([{ ...inside, canSpeak: false }])).toEqual([]);
    expect(visit([{ ...inside, canSpeak: false }, inside])).toEqual(['Hoi Chef!']);
  });

  test('asks once at the counter, after the greeting', () => {
    const atCounter = { ...inside, isAtCounter: true };
    expect(visit([atCounter, inside, atCounter])).toEqual(['Hoi Chef!', 'Was dörfs si, Chef?']);
  });

  test('says goodbye once, also without an order, and not to somebody far away', () => {
    expect(visit([inside, atDoor, {}], LINES)).toEqual(['Hoi Chef!', 'Tschau Chef!']);
    expect(visit([inside, {}], LINES)).toEqual(['Hoi Chef!']);
    expect(visit([atDoor], LINES)).toEqual([]);
  });

  test('says goodbye to a guest who orders before the greeting, without greeting them afterwards', () => {
    const said: string[] = [];
    const host = new ShopHost({ ...LINES, working: ['Chunnt sofort, Chef!'] }, (line) => said.push(line));
    const here = { isInside: true, isAtCounter: true, distance: 2, canSpeak: true };
    host.takeOrder();
    for (let time = 0; time < 10; time += STEP) host.update(STEP, here);
    host.update(STEP, { ...here, isInside: false, isAtCounter: false });
    expect(said).toEqual(['Chunnt sofort, Chef!', 'Tschau Chef!']);
  });

  test('never says the same greeting twice in a row', () => {
    const said = visit(
      Array.from({ length: 16 }, (_, i) => (i % 2 ? {} : inside)),
      {
        ...shop.host,
        goodbyes: [],
      },
    );
    expect(said).toHaveLength(8);
    said.forEach((line, i) => {
      expect(line).not.toBe(said[i - 1]);
    });
  });

  test('says «Chef» in every line and has a voice for it', () => {
    for (const line of Object.values(shop.host).flat()) {
      expect(line).toContain('Chef');
      expect(Object.keys(voices)).toContain(line);
    }
  });
});

describe('the order', () => {
  const near = { isInside: true, isInReach: true };
  const started = (): DoenerOrder => {
    const order = new DoenerOrder();
    order.start(2);
    return order;
  };

  test('is handed over once, within 4 seconds', () => {
    const order = started();
    expect(order.update(CUTTING_SECONDS - 0.1, near)).toBe(null);
    expect(order.isCutting).toBe(true);
    expect(order.update(0.2, near)).toBe(2);
    expect(order.update(1, near)).toBe(null);
    expect(CUTTING_SECONDS).toBeLessThan(4);
  });

  test('waits for a guest who walks around, and ends when they leave', () => {
    const order = started();
    expect(order.update(5, { isInside: true, isInReach: false })).toBe(null);
    expect(order.isRunning).toBe(true);
    expect(order.update(0.1, near)).toBe(2);
    const left = started();
    expect(left.update(5, { isInside: false, isInReach: true })).toBe(null);
    expect(left.isRunning).toBe(false);
  });
});

describe('the Döner in the hand', () => {
  const { rod, round } = createPartShapes();
  const held = createHeldDoener(
    { parts: createPartsBuilder(rod), shapes: { rod, ball: round, cube: rod } },
    shop.order.kinds.map(({ fillings }) => fillings),
  );

  test('is hidden until it is bought, and only the bought kind is shown', () => {
    expect(held.group.visible).toBe(false);
    held.show(1);
    expect(held.group.visible).toBe(true);
    expect(held.group.children.map(({ visible }) => visible)).toEqual([false, true, false, true]);
    held.group.traverse((part) => {
      expect(part.userData.own).toBe(true);
    });
  });

  test('gets smaller with the bites', () => {
    const heights = [1, 0.7, 0.4, 0.1].map(heightAfterBites);
    expect(heights[0]).toBe(1);
    for (let i = 1; i < heights.length; i++) expect(heights[i]).toBeLessThan(heights[i - 1] ?? 0);
  });
});
