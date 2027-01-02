import { describe, expect, it } from 'vitest';
import { nearestOutside, streetPieces, type StreetPiece } from '../../src/domain/map/nearest-outside';

const STREET: StreetPiece[] = [
  [
    { x: -60, z: 20 },
    { x: 60, z: 20 },
  ],
];
const everywhere = () => true;

describe('nearestOutside', () => {
  it('stays at the place itself if it is free', () => {
    expect(nearestOutside({ x: 5, z: 5 }, STREET, everywhere)).toEqual({ x: 5, z: 5 });
  });

  it('leaves a building on the nearer side', () => {
    const isOutside = (x: number, z: number) => Math.abs(x) > 10 || z < -10 || z > 10;
    expect(nearestOutside({ x: 7, z: 0 }, STREET, isOutside)).toEqual({ x: 11, z: 0 });
  });

  it('does not land in a closed courtyard', () => {
    // Walls of 2 m around a courtyard of 10 m
    const isWall = (x: number, z: number) => {
      const edge = Math.max(Math.abs(x), Math.abs(z));
      return edge >= 5 && edge <= 7;
    };
    const place = nearestOutside({ x: 0, z: 0 }, STREET, (x, z) => !isWall(x, z));
    expect(place && Math.max(Math.abs(place.x), Math.abs(place.z))).toBe(8);
  });

  it('finds a free place without any street', () => {
    expect(nearestOutside({ x: 0, z: 0 }, [], (x) => x > 20)).toEqual({ x: 21, z: 0 });
  });

  it('returns null if nothing is free', () => {
    expect(nearestOutside({ x: 0, z: 0 }, STREET, () => false)).toBeNull();
  });
});

describe('streetPieces', () => {
  it('leaves out bridges and returns metres', () => {
    const roads = [
      ['Gasse', 'residential', 0, 5, [0, 0, 1000, 0, 1000, 500]],
      ['Brücke', 'primary', 1, 8, [0, 0, 100, 100]],
    ] as const;
    const tile = { cx: 200, cz: -100, roads: roads.map(([...road]) => road) };
    expect([...streetPieces(tile as unknown as Parameters<typeof streetPieces>[0])]).toEqual([
      [
        { x: 200, z: -100 },
        { x: 210, z: -100 },
      ],
      [
        { x: 210, z: -100 },
        { x: 210, z: -95 },
      ],
    ]);
  });
});
