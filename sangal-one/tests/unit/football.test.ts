import { describe, expect, it } from 'vitest';
import { TrainingTalk } from '../../src/app/football/training-talk';
import football from '../../src/content/2027/football.json';
import { football as schema } from '../../src/content/schemas/football';
import voices from '../../src/content/2027/voices.json';
import { aimShot } from '../../src/domain/football/aim';
import {
  Ball,
  BALL_RADIUS,
  passVelocity,
  predictCrossing,
  shotVelocity,
} from '../../src/domain/football/ball';
import { GOAL, isInsideGoal, touchGoal, type GoalContact } from '../../src/domain/football/goal-frame';
import { PitchFrame } from '../../src/domain/football/pitch-frame';
import { Training, type TrainingEvent } from '../../src/domain/football/training';

const FRAME = 1 / 60;
const content = schema.parse(football);

/** Always the same row of numbers between 0 and 1. */
function repeatable(seed = 7): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function shoot(target: { x: number; y: number }, speed = 16, from = { x: 0, z: 11 }) {
  const ball = new Ball(from);
  ball.kick(shotVelocity(ball.place, { ...target, z: 0 }, speed));
  const contacts: GoalContact[] = [];
  for (let time = 0; time < 5; time += FRAME) {
    ball.advance(FRAME, (moved, before) => contacts.push(touchGoal(moved, before)));
  }
  return { ball, contacts: contacts.filter((contact) => contact !== null) };
}

describe('the ball', () => {
  it('bounces lower each time and comes to rest', () => {
    const ball = new Ball({ x: 0, z: 0 });
    ball.kick({ x: 2, y: 5, z: 0 });
    let highest = 0;
    ball.advance(1.2, () => (highest = Math.max(highest, ball.place.y)));
    expect(highest).toBeGreaterThan(1);
    ball.advance(10);
    expect(ball.isMoving).toBe(false);
    expect(ball.place.y).toBe(BALL_RADIUS);
  });

  it('arrives at the end of a pass with the wanted speed', () => {
    const ball = new Ball({ x: 1, z: 13 });
    ball.kick(passVelocity(ball.place, { x: 1, z: 1 }, 2));
    while (ball.place.z > 1) ball.advance(FRAME);
    expect(ball.speed).toBeCloseTo(2, 0);
  });

  it('crosses the line where the keeper expects it', () => {
    const ball = new Ball({ x: 2, z: 12 });
    ball.kick(shotVelocity(ball.place, { x: -3, y: 1.4, z: 0 }, 17));
    const crossing = predictCrossing(ball, 0);
    expect(crossing?.x).toBeCloseTo(-3, 1);
    expect(crossing?.y).toBeCloseTo(1.4, 1);
  });
});

describe('the goal', () => {
  it.each([
    [0, 1],
    [3.3, 0.3],
    [-3.3, 2.1],
  ])('keeps a ball that went in at %f, %f in the net', (x, y) => {
    const { ball, contacts } = shoot({ x, y });
    expect(contacts).toEqual(['goal']);
    expect(isInsideGoal(ball.place), JSON.stringify(ball.place)).toBe(true);
  });

  it.each([
    [4.4, 1],
    [0, 3.2],
  ])('does not count a ball at %f, %f', (x, y) => {
    expect(shoot({ x, y }).contacts).toEqual([]);
  });

  it('has posts and a bar', () => {
    expect(shoot({ x: GOAL.halfWidth, y: 1 }).contacts).toContain('wood');
    expect(shoot({ x: 0, y: GOAL.height }).contacts).toContain('wood');
  });

  it('does not let a ball in from behind', () => {
    const { ball, contacts } = shoot({ x: 0, y: 0.5 }, 12, { x: 0, z: -8 });
    expect(contacts).toEqual([]);
    expect(ball.place.z).toBeLessThan(-GOAL.depth);
  });
});

describe('aiming', () => {
  const from = { x: 4, z: 12 };
  it('follows the eyes of the player', () => {
    const direction = Math.atan2(-2 - from.x, -from.z);
    const target = aimShot({ ...from, direction, pace: 0 }, from, () => 0.5);
    expect(target.x).toBeCloseTo(-2);
  });

  it('still finds the goal when the player looks away', () => {
    const random = repeatable();
    for (let i = 0; i < 50; i++) {
      const target = aimShot({ ...from, direction: 0, pace: 0 }, from, random);
      expect(Math.abs(target.x)).toBeLessThan(GOAL.halfWidth);
    }
  });
});

describe('the training', () => {
  const standing = { x: 3, z: 12, direction: Math.PI, pace: 0 };
  function practise(seconds: number, player: typeof standing | null, seed = 7) {
    const training = new Training(content, repeatable(seed));
    const events: TrainingEvent[] = [];
    for (let time = 0; time < seconds; time += FRAME) events.push(...training.update(FRAME, player));
    return { training, events };
  }

  it('goes on without a player and stays on its places', () => {
    const steps = new Set<string>();
    const training = new Training(content, repeatable());
    for (let time = 0; time < 60; time += FRAME) {
      training.update(FRAME, null);
      steps.add(training.step);
    }
    expect([...steps].sort()).toEqual(['atKeeper', 'atPasser', 'toKeeper', 'toPasser']);
    expect(Math.abs(training.keeper.place.x)).toBeLessThan(1.5);
    expect(training.tally.shot).toBe(0);
  });

  it('greets, passes and lets the player shoot', () => {
    const { events } = practise(20, standing);
    expect(events.slice(0, 4)).toEqual(['greeting', 'passToPlayer', 'passReceived', 'shot']);
  });

  it('sees goals as well as saves and never gets stuck', () => {
    const { tally } = practise(900, standing).training;
    expect(tally.shot).toBeGreaterThan(50);
    expect(tally.goal / tally.shot).toBeGreaterThan(0.2);
    expect(tally.save / tally.shot).toBeGreaterThan(0.2);
    expect(tally.goal + tally.save + tally.miss).toBeGreaterThanOrEqual(tally.shot - 1);
    expect(tally.greeting).toBe(1);
  });

  it('kicks at once and harder when the player runs into the ball', () => {
    const training = new Training(content, repeatable());
    for (let time = 0; time < 20 && training.step !== 'toPlayer'; time += FRAME) {
      training.update(FRAME, standing);
    }
    const { x, z } = training.ball.place;
    const events = training.update(FRAME, { x, z: z + 0.3, direction: Math.PI, pace: 7 });
    expect(events).toEqual(['passReceived', 'shot']);
    expect(training.ball.speed).toBeGreaterThan(19);
  });

  it('takes the ball back when the player leaves it', () => {
    const training = new Training(content, repeatable());
    const isPassed = () => training.step === 'toPlayer';
    for (let time = 0; time < 20 && !isPassed(); time += FRAME) training.update(FRAME, standing);
    expect(isPassed()).toBe(true);
    for (let time = 0; time < 30; time += FRAME) training.update(FRAME, null);
    expect(training.tally.passReceived).toBe(0);
    expect(['atPasser', 'toKeeper', 'atKeeper', 'toPasser']).toContain(training.step);
  });
});

describe('the frame of the pitch', () => {
  it('converts there and back', () => {
    const frame = new PitchFrame({ x: 1484, z: -1481 }, -2.1);
    const back = frame.toLocal(frame.toWorld({ x: 3, z: 12 }));
    expect(back.x).toBeCloseTo(3);
    expect(back.z).toBeCloseTo(12);
  });
});

describe('what the two say', () => {
  const texts = Object.values(content.lines).flatMap((lines) => lines.map(({ text }) => text));

  it.each(texts)('has a voice for «%s»', (text) => {
    expect(Object.keys(voices)).toContain(text);
  });

  it('marks the real people as a parody', () => {
    expect(content.note).toBe('Parodie');
  });

  it('does not repeat itself and waits for the other one', () => {
    const talk = new TrainingTalk(content.lines, () => 0);
    const first = talk.choose('greeting', () => 2);
    expect(talk.speaker).toBe(first?.by);
    expect(talk.choose('waiting', () => 2)).toBeNull();
    talk.update(3);
    expect(talk.choose('greeting', () => 2)).not.toBe(first);
  });
});
