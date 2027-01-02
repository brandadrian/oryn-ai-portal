import { describe, expect, it } from 'vitest';
import { createStrip, type Floor, type Room } from '../../src/domain/levels/level-map';
import { findWallPieces } from '../../src/domain/underpass/wall-segments';

const FLOOR = -3;

const createRoom = (left: number, top: number, right: number, bottom: number, height = FLOOR): Room => ({
  ring: Float32Array.from([left, top, right, top, right, bottom, left, bottom]),
  height,
});

const hall = createRoom(0, 0, 10, 5);

/** Closed parts of the north wall of the hall, from west to east. */
function findNorthWall(others: Floor[]): [start: number, end: number][] {
  const wall = { from: { x: 0, z: 0 }, to: { x: 10, z: 0 }, bottom: () => FLOOR, floor: hall };
  return findWallPieces(wall, [hall, ...others]).map(({ start, end }) => [start, end]);
}

const createStairs = (x: number, width: number, height: number): Floor =>
  createStrip({
    from: { x, z: 0 },
    to: { x, z: -8 },
    startHeight: height,
    endHeight: height + 3,
    halfWidth: width / 2,
  });

const CLOSED = [[0, 2], [2, 4], [4, 6], [6, 8], [8, 10]]; // prettier-ignore

describe('findWallPieces', () => {
  it.each<[string, Floor[], number[][]]>([
    ['without a neighbour the wall is closed', [], CLOSED],
    // prettier-ignore
    ['a room behind the wall leaves a gap', [createRoom(4, -5, 6, 0)], [[0, 2], [2, 4], [6, 8], [8, 10]]],
    ['a neighbour that overlaps the own room leaves no gap', [createRoom(4, 0, 6, 3)], CLOSED],
    ['a room on another level leaves no gap', [createRoom(4, -5, 6, 0, 0)], CLOSED],
    ['stairs leave a gap', [createStairs(2, 2, FLOOR)], [[0, 1], [3, 5], [5, 7], [7, 9], [9, 10]]], // prettier-ignore
    // prettier-ignore
    ['gap at the western end', [createRoom(0, -5, 3, 0)], [[3, 5], [5, 7], [7, 9], [9, 10]]],
    // prettier-ignore
    ['gap at the eastern end', [createRoom(7, -5, 10, 0)], [[0, 2], [2, 4], [4, 6], [6, 7]]],
    // prettier-ignore
    ['two gaps', [createRoom(2, -5, 4, 0), createStairs(7, 2, FLOOR)], [[0, 2], [4, 6], [8, 10]]],
    // prettier-ignore
    ['two neighbours side by side form one gap', [createRoom(3, -5, 5, 0), createRoom(5, -5, 7, 0)], [[0, 2], [2, 3], [7, 9], [9, 10]]],
    // prettier-ignore
    ['whole wall open', [createRoom(0, -5, 5, 0), createStairs(7.5, 5, FLOOR)], []],
    // prettier-ignore
    ['a neighbour 0.5 higher', [createRoom(4, -5, 6, 0, -2.5)], [[0, 2], [2, 4], [6, 8], [8, 10]]],
    // prettier-ignore
    ['a neighbour too high', [createRoom(4, -5, 6, 0, 0)], CLOSED],
    // prettier-ignore
    ['room and stairs together', [createRoom(1, -5, 3, 0), createStairs(6.5, 3, FLOOR)], [[0, 1], [3, 5], [8, 10]]],
  ])('%s', (_name, others, expected) => {
    expect(findNorthWall(others)).toEqual(expected);
  });

  it('knows on which side the floor lies', () => {
    const [north, south] = [0, 10].map((x) => ({ x, z: 0 }));
    if (!north || !south) throw new Error('two corners expected');
    const wall = { bottom: () => FLOOR, floor: hall };
    expect(findWallPieces({ ...wall, from: north, to: south }, [hall])[0]?.innerSide).toBe(1);
    expect(findWallPieces({ ...wall, from: south, to: north }, [hall])[0]?.innerSide).toBe(-1);
  });
});
