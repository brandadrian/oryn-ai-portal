// Rules of the rental scooters without the game: where one may stand, how a group is parked, help and sounds
import { describe, expect, test, vi } from 'vitest';
import scootersJson from '../../../src/content/2027/scooters.json';
import { ScooterSounds, type ScooterMixer } from '../../../src/audio/scooter-sounds';
import {
  canStandAt,
  reachBesideWay,
  waysAround,
  type ScooterGround,
  type Way,
} from '../../../src/domain/traffic/scooter-ground';
import { parkGroup, type ParkingWorld, type ScooterPlace } from '../../../src/domain/traffic/scooter-parking';
import { createRandom } from '../../../src/shared/random';
import { schemas } from '../../../src/content/schemas';
import { scooterHelp } from '../../../src/ui/scooter-help';

const scooters = schemas.scooters.parse(scootersJson);
const footway: Way = { x1: 0, z1: -50, x2: 0, z2: 50, kind: 'footway', halfWidth: 0.95 };
const street: Way = { x1: 6, z1: -50, x2: 6, z2: 50, kind: 'residential', halfWidth: 2.7 };

function openGround(changes: Partial<ScooterGround> = {}): ScooterGround {
  return {
    parking: scooters.parking,
    halfLength: scooters.vehicle.len / 2,
    gapAt: () => 10,
    groundAt: () => 0,
    isOutside: () => false,
    isInOldTown: () => false,
    isOnBridgeOrUnderpass: () => false,
    surfaceAt: () => 'paved',
    oldTownLanes: [],
    visitWays: (_x, _z, _radius, visit) => {
      for (const way of [footway, street]) visit(way.x1, way.z1, way.x2, way.z2, way.kind);
    },
    ...changes,
  };
}

describe('where a scooter may stand', () => {
  test('beside a footway, not on it and not too close to traffic', () => {
    const ground = openGround();
    expect(canStandAt(ground, -2, 0, 0, [footway, street])).toBe(true);
    expect(canStandAt(ground, -1, 0, 0, [footway, street])).toBe(false);
    expect(canStandAt(ground, 3, 0, 0, [footway, street])).toBe(false);
  });

  test('not at walls, on water, bridges or outside the map', () => {
    const ways = [footway];
    expect(canStandAt(openGround({ gapAt: () => 0.5 }), -2, 0, 0, ways)).toBe(false);
    expect(canStandAt(openGround({ surfaceAt: () => 'water' }), -2, 0, 0, ways)).toBe(false);
    expect(canStandAt(openGround({ isOnBridgeOrUnderpass: () => true }), -2, 0, 0, ways)).toBe(false);
    expect(canStandAt(openGround({ isOutside: () => true }), -2, 0, 0, ways)).toBe(false);
  });

  test('grass is private ground soon after the way, pavement and the old town reach further', () => {
    expect(reachBesideWay('grass')).toBeLessThan(reachBesideWay(''));
    expect(reachBesideWay('paved')).toBe(7);
    expect(reachBesideWay('', true)).toBe(7);
  });

  test('ways around a place get their half width from scooters.json', () => {
    const ways = waysAround(openGround(), 0, 0, 10);
    expect(ways.map((way) => [way.kind, way.halfWidth])).toEqual([
      ['footway', 0.95],
      ['residential', 2.7],
    ]);
  });
});

describe('parking a group', () => {
  test('all scooters of a group stand where scooters may stand', () => {
    const parked: ScooterPlace[] = [];
    const ground = openGround();
    const world: ParkingWorld = {
      ...ground,
      dice: (seed) => createRandom(seed + 1),
      busStops: [],
      firstLivery: scooters.liveries[0]?.share ?? 1,
      width: scooters.vehicle.wid,
      standing: () => parked,
      park: (place) => parked.push(place),
    };
    const search = parkGroup({ x: -3, z: 0, count: 3, radius: 22 }, world);
    while (!search.next().done);
    expect(parked).toHaveLength(3);
    for (const place of parked)
      expect(canStandAt(ground, place.x, place.z, place.a, [footway, street])).toBe(true);
  });
});

describe('help and sounds', () => {
  test('the help line names the keys to rent, leave and ring', () => {
    expect(scooterHelp(scooters.texts, 'beside')).toContain(scooters.texts.rent);
    expect(scooterHelp(scooters.texts, 'riding')).toContain(scooters.texts.ring);
    expect(scooterHelp(scooters.texts, 'none')).toBeNull();
  });

  test('without sound nothing plays', () => {
    const tone = vi.fn();
    const mixer = { isPlaying: () => false, tone, burst: vi.fn() } as unknown as ScooterMixer;
    const sounds = new ScooterSounds(mixer);
    sounds.ring();
    sounds.lock(true);
    sounds.hum(false, { speed: 3, topSpeed: 6, isPushing: true });
    expect(tone).not.toHaveBeenCalled();
  });
});
