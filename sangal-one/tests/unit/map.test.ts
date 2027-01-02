import { describe, expect, it } from 'vitest';
import { readAddress } from '../../src/domain/map/address-spot';
import { LabelSpace } from '../../src/domain/map/label-space';
import { MapGesture } from '../../src/domain/map/map-gesture';
import { visibleSheets } from '../../src/domain/map/map-sheets';
import { MapView, pointOnCanvas } from '../../src/domain/map/map-view';

const CANVAS = { width: 600, height: 400 };
const CITY = { west: -2000, east: 3000, north: -1000, south: 2000 };

function createView(scale: number): MapView {
  const view = new MapView();
  view.centreOn({ x: 100, z: -50 });
  view.scale = scale;
  return view;
}

describe('MapView', () => {
  it('keeps the place under the mouse while zooming', () => {
    const view = createView(1);
    const mouse = { x: 120, y: -80 };
    const before = view.placeAt(mouse);
    view.zoom(1.7, mouse);
    expect(view.scale).toBeCloseTo(1.7);
    expect(view.placeAt(mouse).x).toBeCloseTo(before.x);
    expect(view.placeAt(mouse).z).toBeCloseTo(before.z);
  });

  it.each([
    [1000, 2.4],
    [0.001, 0.075],
  ])('does not zoom further than the limit with factor %d', (factor, scale) => {
    const view = createView(1);
    view.zoom(factor, { x: 0, y: 0 });
    expect(view.scale).toBe(scale);
  });

  it('finds the position of a place and back', () => {
    const view = createView(0.5);
    const position = view.positionOf({ x: 300, z: 150 }, CANVAS);
    expect(position).toEqual({ x: 400, y: 300 });
    expect(view.placeAt({ x: position.x - 300, y: position.y - 200 })).toEqual({ x: 300, z: 150 });
  });

  it('knows the visible area', () => {
    expect(createView(2).visibleArea(CANVAS)).toEqual({ west: -50, east: 250, north: -150, south: 50 });
  });
});

describe('pointOnCanvas', () => {
  const box = { left: 10, top: 20, width: 1200, height: 400 };

  // The canvas is 600 x 400 pixels large on the page, 300 pixels on both sides stay empty
  it.each([
    [
      { x: 610, y: 220 },
      { x: 0, y: 0 },
    ],
    [
      { x: 310, y: 20 },
      { x: -300, y: -200 },
    ],
  ])('%o lies at %o', (pointer, expected) => {
    expect(pointOnCanvas(pointer, box, CANVAS)).toEqual(expected);
  });
});

describe('MapGesture', () => {
  it('a short press is a tap and does not move the map', () => {
    const view = createView(1);
    const gesture = new MapGesture(view);
    gesture.press(1, { x: 0, y: 0 });
    expect(gesture.move(1, { x: 3, y: 2 })).toBe(false);
    expect(gesture.release(1)).toBe(true);
    expect(view.x).toBe(100);
  });

  it('dragging moves the map and is not a tap', () => {
    const view = createView(2);
    const gesture = new MapGesture(view);
    gesture.press(1, { x: 0, y: 0 });
    expect(gesture.move(1, { x: 40, y: -20 })).toBe(true);
    expect([view.x, view.z]).toEqual([80, -40]);
    expect(gesture.release(1)).toBe(false);
  });

  it('two fingers zoom by the change of their distance and never tap', () => {
    const view = createView(1);
    const gesture = new MapGesture(view);
    gesture.press(1, { x: -50, y: 0 });
    gesture.press(2, { x: 50, y: 0 });
    expect(gesture.move(2, { x: 50, y: 0 })).toBe(false);
    expect(gesture.move(2, { x: 150, y: 0 })).toBe(true);
    expect(view.scale).toBeCloseTo(2);
    expect(gesture.release(2)).toBe(false);
    expect(gesture.release(1)).toBe(false);
  });

  it('ignores a finger that was never pressed and one that was taken away', () => {
    const gesture = new MapGesture(createView(1));
    expect(gesture.move(1, { x: 9, y: 9 })).toBe(false);
    gesture.press(1, { x: 0, y: 0 });
    gesture.cancel(1);
    expect(gesture.release(1)).toBe(false);
  });
});

describe('visibleSheets', () => {
  const namesIn = (west: number, east: number, north: number, south: number, scale = 1) =>
    visibleSheets(CITY, { west, east, north, south }, scale).map(({ name }) => name);

  it.each([
    [
      [-100, 100, 100, 200],
      ['map_1_1', 'map_2_1'],
    ],
    [[-1900, -1800, -900, -800], ['map_0_0']],
    [[2500, 9000, 1500, 9000], ['map_4_2']],
    [
      [-2000, -1000, -1000, 0],
      ['map_0_0', 'map_0_1', 'map_1_0', 'map_1_1'],
    ],
    [
      [0, 1000, 0, 1000],
      ['map_2_1', 'map_2_2', 'map_3_1', 'map_3_2'],
    ],
    [
      [-2500, 3500, -1500, 2500],
      [
        'map_0_0',
        'map_0_1',
        'map_0_2',
        'map_1_0',
        'map_1_1',
        'map_1_2',
        'map_2_0',
        'map_2_1',
        'map_2_2',
        'map_3_0',
        'map_3_1',
        'map_3_2',
        'map_4_0',
        'map_4_1',
        'map_4_2',
      ],
    ],
    [[2999, 3000, 1999, 2000], ['map_4_2']],
    [[-1000, -999, -1000, -999], ['map_1_0']],
    [[0, 1, 0, 1], ['map_2_1']],
  ] as [area: [number, number, number, number], expected: string[]][])(
    'the area %j shows %j',
    (area, expected) => {
      expect(namesIn(...area)).toEqual(expected);
    },
  );

  it('needs no sheets from far away', () => {
    expect(namesIn(-100, 100, 100, 200, 0.29)).toEqual([]);
  });

  it('knows where a sheet lies', () => {
    const area = { west: 0, east: 10, north: 0, south: 10 };
    expect(visibleSheets(CITY, area, 1)).toEqual([{ name: 'map_2_1', west: 0, north: 0 }]);
  });
});

describe('LabelSpace', () => {
  it('gives the same space only once', () => {
    const space = new LabelSpace(CANVAS);
    expect(space.take({ x: 100, y: 100 }, 30, 12)).toBe(true);
    expect(space.take({ x: 150, y: 105 }, 30, 12)).toBe(false);
    expect(space.take({ x: 100, y: 120 }, 30, 12)).toBe(true);
  });

  it('refuses names outside of the map', () => {
    const space = new LabelSpace(CANVAS);
    expect(space.take({ x: -21, y: 10 }, 30, 12)).toBe(false);
    expect(space.take({ x: 10, y: 401 }, 30, 12)).toBe(false);
  });
});

describe('readAddress', () => {
  it.each([
    ['#-151,-153', { x: -151, z: -153 }],
    ['#480,-800,1.06', { x: 480, z: -800, angle: 1.06 }],
    ['#olma', null],
    ['#0,0', { x: 0, z: 0 }],
    ['#-151,-153,0', { x: -151, z: -153, angle: 0 }],
    ['#151,153,-1.5', { x: 151, z: 153, angle: -1.5 }],
    ['480,-800', null],
    ['#480.5,-800', null],
  ])('reads %s', (hash, expected) => {
    expect(readAddress(hash)).toEqual(expected);
  });
});
