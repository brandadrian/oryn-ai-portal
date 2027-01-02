import { describe, expect, it } from 'vitest';
import { Visit, type VisitEvent, type VisitSurroundings } from '../../src/domain/visits/visit';
import { WalkField } from '../../src/domain/visits/walk-field';
import { distanceBetween, isLineFree, type Point } from '../../src/shared/geometry';

const SETTINGS = {
  arrival: 'Hi',
  chat: ['So'],
  farewell: 'Bye',
  staySeconds: 10,
  speed: 3,
  stopDistance: 2,
};
const FRAME = 1 / 30;

/** A wall between x = 4 and x = 5 with a gap at the far end. */
const isBesideWall = (x: number, z: number) => !(x > 4 && x < 5 && z < 9);

function createTown(player: Point, isFree = isBesideWall): VisitSurroundings {
  return {
    player: { ...player, isDriving: false },
    pathToPlayer: (from) => new WalkField(player, isFree).pathFrom(from),
    isLineFree: (from, to) => isLineFree(from, to, 0.3, isFree),
    canStandAt: ({ x, z }) => isFree(x, z),
    isSeen: () => false,
    hiddenPlace: () => ({ x: player.x - 15, z: player.z }),
  };
}

function run(visit: Visit, town: VisitSurroundings, seconds: number): VisitEvent[] {
  const events: VisitEvent[] = [];
  for (let i = 0; i < seconds / FRAME; i++) {
    const event = visit.update(FRAME, town);
    if (event) events.push(event);
  }
  return events;
}

describe('Visit', () => {
  it('walks around a wall, never through it', () => {
    const player = { x: 0, z: 0 };
    const town = createTown(player);
    const visit = new Visit({ x: 10, z: 0 }, 0, SETTINGS);
    for (let i = 0; i < 20 / FRAME && visit.state === 'coming'; i++) {
      visit.update(FRAME, town);
      expect(isBesideWall(visit.place.x, visit.place.z)).toBe(true);
    }
    expect(visit.state).toBe('staying');
    expect(distanceBetween(visit.place, player)).toBeLessThanOrEqual(SETTINGS.stopDistance);
  });

  it('arrives, says goodbye and is gone', () => {
    const visit = new Visit({ x: -8, z: 0 }, 0, SETTINGS);
    expect(run(visit, createTown({ x: 0, z: 0 }), 40)).toEqual(['arrived', 'farewell', 'gone']);
  });

  it('follows when the player walks on', () => {
    const visit = new Visit({ x: -4, z: 0 }, 0, SETTINGS);
    run(visit, createTown({ x: 0, z: 0 }), 2);
    const next = { x: -12, z: 3 };
    run(visit, createTown(next), 6);
    expect(distanceBetween(visit.place, next)).toBeLessThanOrEqual(SETTINGS.stopDistance);
  });

  it('comes after a jump to another part of the city', () => {
    const visit = new Visit({ x: -8, z: 0 }, 0, SETTINGS);
    const town = createTown({ x: 900, z: 900 });
    expect(run(visit, town, 12)).toContain('arrived');
  });

  it('waits beside the road until the player gets out', () => {
    const visit = new Visit({ x: -8, z: 0 }, 0, SETTINGS);
    const town = createTown({ x: 0, z: 0 });
    expect(run(visit, { ...town, player: { ...town.player, isDriving: true } }, 10)).toEqual([]);
    expect(run(visit, town, 3)).toEqual(['arrived']);
  });
});

describe('WalkField', () => {
  it('knows no way into a closed room', () => {
    const isOutside = (x: number, z: number) => Math.max(Math.abs(x - 10), Math.abs(z)) > 3;
    const field = new WalkField({ x: 0, z: 0 }, isOutside);
    expect(field.pathFrom({ x: 10, z: 0 })).toEqual([]);
    expect(field.pathFrom({ x: 20, z: 0 }).at(-1)).toEqual({ x: 0, z: 0 });
  });

  it('has no way from outside its area', () => {
    expect(new WalkField({ x: 0, z: 0 }, () => true).pathFrom({ x: 50, z: 0 })).toEqual([]);
  });
});
