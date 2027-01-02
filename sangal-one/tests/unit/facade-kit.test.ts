import { BoxGeometry, MeshBasicMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import spisergasse from '../../src/content/2027/spisergasse.json';
import { schemas } from '../../src/content/schemas';
import { directionOfWall } from '../../src/shared/geometry';
import { createRandomFor } from '../../src/shared/random';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { isShown } from '../../src/world/building-kit/facade/facade-detail';
import { readHouseLook } from '../../src/world/building-kit/house-look';
import {
  divideFront,
  planBays,
  type Shop,
  type ShopFront,
} from '../../src/world/building-kit/shop-front/shop-front';
import { WallFrame } from '../../src/world/building-kit/wall-frame';

const shop = (share?: number): Shop => ({
  sign: 'Test',
  signColor: '#000000',
  textColor: '#ffffff',
  goods: 'empty',
  share,
});

describe('CityBatch', () => {
  it('sorts parts of the kit into cells of 85 metres', () => {
    const batch = new CityBatch(new BoxGeometry());
    for (const x of [1, 84, 86]) batch.part('pane', [x, 0, 1], [1, 1, 1], 0);
    expect([...batch.parts].map(([key, { copies }]) => [key, copies.length])).toEqual([['pane|0,0', 2], ['pane|1,0', 1]]); // prettier-ignore
  });

  it('joins faces with the same material', () => {
    const batch = new CityBatch(new BoxGeometry());
    const stone = new MeshBasicMaterial();
    batch.quad(stone, [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]); // prettier-ignore
    batch.area(stone, [[0, 0], [5, 0], [5, 5]], 2); // prettier-ignore
    expect(batch.trianglesOf(stone).map(({ length }) => length)).toEqual([27, 18]);
  });
});

it('a wall frame counts from the middle of the wall, outwards to the street', () => {
  const line = { from: { x: 0, z: 0 }, to: { x: 4, z: 0 }, base: 1, eave: 9 };
  const frame = new WallFrame(new CityBatch(new BoxGeometry()), line);
  expect([frame.length, frame.height, frame.turn]).toEqual([4, 8, directionOfWall(line.from, line.to)]);
  expect(frame.at(-2, 3, 0.5)).toEqual([0, 4, 0.5]);
});

it('a house always gets the same numbers', () => {
  const [first, second] = [createRandomFor(311107303), createRandomFor('311107303')];
  expect([first(), first()]).toEqual([second(), second()]);
});

describe('shop fronts', () => {
  it('share the wall by their size', () => {
    const parts = divideFront([shop(), shop(3)], 8);
    expect(parts.map(({ left, right }) => [left, right])).toEqual([[-4, -2], [-2, 4]]); // prettier-ignore
  });

  it('have doors only where the content says so', () => {
    const front = { bayWidth: 2, doorBay: 1, shops: [shop()] } as unknown as ShopFront;
    const doorsOf = (hasDoors: boolean) =>
      planBays(front, divideFront(front.shops, 6), 6, hasDoors).map(({ isDoor }) => isDoor);
    expect(doorsOf(true)).toEqual([false, true, false]);
    expect(doorsOf(false)).toEqual([false, false, false]);
  });
});

it('far parts take over where near parts end', () => {
  const range = { near: 50, far: 200, hood: 90, part: 150, small: 70 };
  expect([isShown('pane', 999, range), isShown('part', 149, range), isShown('part', 151, range)]).toEqual([true, true, false]); // prettier-ignore
});

describe('houses of a street', () => {
  it('turn colours into numbers and leave out what is not known', () => {
    const look = readHouseLook({ color: '#ff0000', stone: '#0000ff', axis: 2 });
    expect(look).toEqual({ color: 0xff0000, stone: 0x0000ff, axis: 2 });
  });

  it('name the mistake and its place', () => {
    const [id = ''] = Object.keys(spisergasse.houses);
    const broken = { ...spisergasse, houses: { [id]: { color: '#ff0000', stone: '#0000ff', axis: -1 } } };
    const { error } = schemas.spisergasse.safeParse(broken);
    expect(error?.issues.map(({ path, message }) => [path.join('.'), message])).toEqual([
      [`houses.${id}.axis`, 'must be a length in metres above 0'],
    ]);
  });
});
