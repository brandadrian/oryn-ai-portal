import { describe, expect, it } from 'vitest';
import {
  addPiecesToLevels,
  addPiersToLevels,
  archEndsOf,
  GreatArch,
  piecesOf,
  piersOf,
  type BridgeShape,
  type Pier,
} from '../../src/domain/city/bridge';
import { roadKindOf } from '../../src/domain/city/road-kinds';
import { LevelMap } from '../../src/domain/levels/level-map';
import { CameraLevel, PlayerLevel } from '../../src/domain/levels/player-level';

/** East along z = 0, then a right-angled bend to the south. 6 m above the ground, one pier in the middle */
const BRIDGE: BridgeShape = {
  kind: 'primary',
  name: 'Brugg',
  halfWidth: 3,
  thickness: 1,
  line: [
    [0, 0, 6],
    [40, 0, 6],
    [40, 30, 6],
  ],
  piers: [[20, 0, 0, 6, Math.PI / 2]],
  reach: [-3, 3],
};

const firstPier = ([pier]: Pier[]): [Pier] => {
  if (!pier) throw new Error('no pier');
  return [pier];
};

function createWorld(isDriving = false) {
  const levels = new LevelMap();
  addPiecesToLevels(levels, BRIDGE, piecesOf(BRIDGE.line));
  addPiersToLevels(levels, BRIDGE, piersOf(BRIDGE));
  return { levels, groundAt: () => 0, isDriving: () => isDriving };
}

describe('bridge', () => {
  it('has a mitre at the bend, so that its edges meet', () => {
    const [first, second] = piecesOf(BRIDGE.line);
    expect(first?.startMitre).toMatchObject({ extra: 0 });
    expect(first?.endMitre.x).toBeCloseTo(-1);
    expect(first?.endMitre.z).toBeCloseTo(1);
    expect(second?.startMitre).toEqual(first?.endMitre);
    expect(second?.before).toBe(40);
  });

  it('hangs its arches between the ends and the piers', () => {
    const row = archEndsOf({ ...BRIDGE, line: BRIDGE.line.slice(0, 2) }, firstPier(piersOf(BRIDGE)));
    expect(row.map(({ x }) => x)).toEqual([0, 20, 40]);
    expect(row[0]?.top).toBe(5);
  });

  it('puts the piers in the middle of a great arch onto it', () => {
    const piers = piersOf({
      ...BRIDGE,
      piers: [
        [0, 0, -50, 1, Math.PI / 2],
        [30, 0, -40, 1, Math.PI / 2],
        [80, 0, -10, 1, Math.PI / 2],
      ],
    });
    const [middle, near, far] = piers;
    if (!middle || !near || !far) throw new Error('no piers');
    const arch = new GreatArch([middle, near, far]);
    expect(arch.heightAt(0)).toBe(arch.crown);
    expect(arch.heightAt(67)).toBeCloseTo(-43);
    expect(arch.carry(near)).toMatchObject({ isOnArch: true, foot: arch.heightAt(30) + 1.5 });
    expect(arch.carry(far)).toBe(far);
  });

  it('names slip roads like the road they lead to', () => {
    expect(roadKindOf('primary_link')).toBe('primary');
  });
});

describe('level of the player', () => {
  it('stays on the bridge or below it', () => {
    const player = new PlayerLevel(createWorld());
    player.moveTo({ x: 10, z: 0 });
    expect(player.height).toBe(0);
    expect(player.topAt(10, 0)).toBeCloseTo(6.04);
    player.height = 6;
    player.moveTo({ x: 11, z: 0 });
    expect(player.height).toBeCloseTo(6.04);
    expect(player.floor?.name).toBe('Brugg');
    // A jump always ends on the ground
    player.moveTo({ x: 30, z: 0 });
    expect(player.height).toBe(0);
  });

  it('is blocked by a pier below and by the edge above', () => {
    const player = new PlayerLevel(createWorld());
    player.moveTo({ x: 15, z: 0 });
    expect(player.isSolid(20, 0)).toBe(true);
    expect(player.isSolid(15, 0)).toBeNull();
    player.height = 6;
    player.moveTo({ x: 15, z: 0 });
    expect(player.isSolid(20, 0)).toBe(false);
    expect(player.isSolid(15, 4)).toBe(true);
    expect(player.isSameLevel(15, 0)).toBe(false);
  });

  it('keeps the camera below a bridge over the head', () => {
    const world = createWorld();
    const player = new PlayerLevel(world);
    const camera = new CameraLevel(player, world);
    player.moveTo({ x: 15, z: 0 });
    expect(camera.heightAt(15, 0, 9, 0)).toBeCloseTo(4.84);
    expect(camera.heightAt(15, 200, 9, 0)).toBe(9);
    expect(camera.isSolid(15, 0)).toBe('city');
    player.height = 6;
    player.moveTo({ x: 15, z: 0 });
    // So high above the ground no house is in the way
    expect(camera.isSolid(15, 20)).toBe(false);
  });
});
