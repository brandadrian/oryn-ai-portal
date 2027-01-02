import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/landmarks.json' with { type: 'json' };
import { landmarks } from '../../src/content/schemas/landmarks';
import { isOnStage } from '../../src/domain/city/water';
import { footbridgeStages, furniturePerTile } from '../../src/world/places/landmarks/props';
import { tileKeyAt } from '../../src/world/places/place-kit/place-surface';

const park = landmarks.parse(content);

describe('furniture of the park', () => {
  const tiles = furniturePerTile(park);

  it('is drawn once, each piece on the tile where it stands', () => {
    let spots = 0;
    let benches = 0;
    for (const [key, { props, benches: near }] of tiles) {
      for (const prop of props)
        for (const [x, , z] of prop.spots) {
          expect(tileKeyAt(x, z)).toBe(key);
          spots++;
        }
      for (const { x, z } of near) expect(tileKeyAt(x, z)).toBe(key);
      benches += near.length;
    }
    expect(spots).toBe(park.props.flatMap((prop) => prop.spots).length);
    expect(benches).toBe(park.parkBenches.length);
  });

  it('leaves the middle of the footbridge free and walkable', () => {
    const [bridge] = park.footbridges;
    const [x, z] = [
      ((bridge?.from[0] ?? 0) + (bridge?.to[0] ?? 0)) / 2,
      ((bridge?.from[1] ?? 0) + (bridge?.to[1] ?? 0)) / 2,
    ];
    const [stage] = footbridgeStages(park.footbridges).stages;
    expect(stage && isOnStage(stage, x, z)).toBe(true);
    expect(stage?.height).toBe(bridge?.height);
  });
});
