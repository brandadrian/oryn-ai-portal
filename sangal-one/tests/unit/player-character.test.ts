import { describe, expect, test } from 'vitest';
import { PlayerSounds } from '../../src/audio/player-sounds';
import { MutterClock } from '../../src/domain/people/mutter-clock';
import { headPose, isBoxer, toCharacterId } from '../../src/domain/people/player-character';
import { findPunchTarget, fistReach, punchPose } from '../../src/domain/people/punch';
import {
  continueEscape,
  isDizzy,
  staggerPose,
  startEscape,
  type EscapeWorld,
  type Runner,
} from '../../src/domain/people/run-away';
import { createRecorder } from './audio-recorder';

const personAt = (x: number, z: number, over: Partial<Runner> = {}): Runner => ({
  group: { visible: true, position: { x, z } },
  ...over,
});

describe('choice of the figure', () => {
  test('an unknown or missing choice leads to Saba, who boxes', () => {
    expect([null, '', 'nobody', 'saba'].map(toCharacterId)).toEqual(['saba', 'saba', 'saba', 'saba']);
    expect(toCharacterId('ueli')).toBe('ueli');
    expect(isBoxer('saba')).toBe(true);
    expect(isBoxer('ueli')).toBe(false);
  });

  test('the head follows the view up to a limit, but not in a vehicle', () => {
    expect(headPose(0, 0.4).nod).toBeCloseTo(0.2);
    expect(headPose(0, 1.45).nod).toBeCloseTo(0.35);
    expect(headPose(0, -1).nod).toBeCloseTo(-0.35);
    expect(headPose(0, null).nod).toBeCloseTo(0);
  });
});

describe('punch', () => {
  // Heading 0 looks towards negative z
  const me = { x: 0, z: 0 };

  test('the fist is drawn back, shoots out and comes back', () => {
    expect(fistReach(0.2)).toBeCloseTo(-0.32);
    expect(fistReach(0.25)).toBeCloseTo(-0.4);
    expect(fistReach(0.45)).toBeCloseTo(1);
    expect(fistReach(1)).toBe(0);
  });

  test('the arm goes up only when the fist is out', () => {
    expect(punchPose(1)).toEqual({ lift: -1.62, sideways: -0.16, forward: 0.16, twist: 0.35 });
    const back = punchPose(-0.4);
    expect(back.lift).toBeCloseTo(0.36);
    expect(back.forward).toBe(0);
    expect(back.twist).toBeCloseTo(-0.14);
  });

  test('hits the nearest person in front', () => {
    const near = personAt(0.2, -1);
    expect(findPunchTarget(me, 0, [personAt(0, -1.6), near, personAt(0, -1.2)])).toBe(near);
  });

  test('misses people behind, beside, far away, hidden or already running', () => {
    const others = [
      personAt(0, 0.5),
      personAt(1, -0.5),
      personAt(0, -2),
      { group: { visible: false, position: { x: 0, z: -1 } } },
      personAt(0, -1, { out: { t: 1, a: 0 } }),
    ];
    expect(findPunchTarget(me, 0, others)).toBeNull();
  });

  test('turns with the player', () => {
    const east = personAt(1, 0);
    expect(findPunchTarget(me, 0, [east])).toBeNull();
    expect(findPunchTarget(me, Math.PI / 2, [east])).toBe(east);
  });
});

describe('running away', () => {
  const openSpace: EscapeWorld = {
    player: () => ({ x: 0, z: 0 }),
    clearanceAt: () => 5,
    isBlocked: () => false,
  };
  const hitPerson = () => {
    const person = personAt(0, -1, { ox: 0, oz: 0 });
    startEscape(person, { x: 0, z: 0 }, () => 0.5);
    return person;
  };

  test('the person hops and staggers on the spot, facing the player', () => {
    const person = hitPerson();
    expect(person.vy).toBe(2.1);
    expect(continueEscape(person, 0.5, openSpace)).toBe(true);
    expect(person).toMatchObject({ ox: 0, oz: 0, scare: 0.45, stride: 0 });
    expect(person.face).toBeCloseTo(0);
    expect(isDizzy(person)).toBe(true);
  });

  test('then runs away from the player', () => {
    const person = hitPerson();
    continueEscape(person, 0.8, openSpace);
    expect(person.oz).toBeCloseTo(-4.4 * 0.8);
    expect(person.ox).toBeCloseTo(0);
    expect(person.scare).toBe(1);
    expect(person.stride).toBeCloseTo(0.8 * 13);
    expect(person.face).toBeCloseTo(Math.PI);
    continueEscape(person, 1, openSpace);
    expect(isDizzy(person)).toBe(false);
  });

  test('the direction varies a little', () => {
    const person = personAt(0, -1);
    startEscape(person, { x: 0, z: 0 }, () => 1);
    expect(person.out?.a).toBeCloseTo(0.25);
  });

  test('swerves around a wall and stops in a dead end', () => {
    const person = hitPerson();
    continueEscape(person, 0.8, { ...openSpace, isBlocked: (x) => x < 0.3 });
    expect(person.ox).toBeGreaterThan(1);
    const stuck = hitPerson();
    continueEscape(stuck, 0.8, { ...openSpace, clearanceAt: () => 0.3 });
    expect(stuck).toMatchObject({ ox: 0, oz: 0 });
  });

  test('ends after a while, sooner when nobody sees it', () => {
    const person = hitPerson();
    expect(continueEscape(person, 4.1, openSpace)).toBe(true);
    expect(continueEscape(person, 0.2, openSpace)).toBe(false);
    expect(person).toMatchObject({ out: null, scare: 0 });
    const hidden = hitPerson();
    hidden.group.visible = false;
    expect(continueEscape(hidden, 0.9, openSpace)).toBe(true);
    expect(continueEscape(hidden, 0.2, openSpace)).toBe(false);
  });

  test('the body tips back most in the middle of the staggering', () => {
    expect(staggerPose(0.375)?.back).toBeCloseTo(-0.42);
    expect(staggerPose(0)).toEqual({ back: -0, sideways: 0 });
    expect(staggerPose(0.75)).toBeNull();
  });
});

describe('muttering', () => {
  test('happens by itself, first after 35 to 75 seconds, then after 50 to 130', () => {
    const clock = new MutterClock(() => 0.5);
    expect(clock.tick(55)).toBe(false);
    expect(clock.tick(0.1)).toBe(true);
    expect(clock.tick(90)).toBe(false);
    expect(clock.tick(0.1)).toBe(true);
  });

  test('on request at most once per 0.9 seconds', () => {
    const clock = new MutterClock(() => 0);
    expect(clock.request(0)).toBe(true);
    expect(clock.request(899)).toBe(false);
    expect(clock.request(900)).toBe(true);
  });

  test('a requested line postpones the next one', () => {
    const clock = new MutterClock(() => 0);
    clock.tick(34);
    clock.request(0);
    expect(clock.tick(19)).toBe(false);
    expect(clock.tick(2)).toBe(true);
  });
});

describe('sounds of the player', () => {
  test('a hit is a dull blow with a falling and a rising tone', () => {
    const effects = createRecorder();
    new PlayerSounds(() => ({ effects, now: 10 })).hit();
    expect(effects.bursts).toMatchObject([{ filter: 'lowpass', at: 10 }]);
    expect(effects.tones.map(({ hertz, glideTo }) => [hertz, glideTo])).toEqual([
      [170, 60],
      [900, 1500],
    ]);
  });

  test('the grumbling rolls seven times and gets lower', () => {
    const effects = createRecorder();
    new PlayerSounds(() => ({ effects, now: 0 })).grumble();
    expect(effects.tones.map(({ hertz }) => hertz)).toEqual([92, 90, 88, 86, 84, 82, 80]);
    expect(effects.bursts.map(({ at }) => at)).toEqual([0, 0.31]);
  });

  test('nothing is played while the sound is off', () => {
    const sounds = new PlayerSounds(() => null);
    expect(() => {
      sounds.swing();
      sounds.hit();
      sounds.grumble();
    }).not.toThrow();
  });
});
