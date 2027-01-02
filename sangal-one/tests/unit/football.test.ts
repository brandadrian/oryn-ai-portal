import { describe, expect, it } from 'vitest';
import { TrainingTalk } from '../../src/app/football/training-talk';
import football from '../../src/content/2027/football.json';
import { football as schema } from '../../src/content/schemas/football';
import voices from '../../src/content/2027/voices.json';
import {
  Ball,
  BALL_RADIUS,
  passVelocity,
  predictCrossing,
  shotVelocity,
} from '../../src/domain/football/ball';
import { GOAL, isInsideGoal, touchGoal, type GoalContact } from '../../src/domain/football/goal-frame';
import { PitchFrame } from '../../src/domain/football/pitch-frame';
import { placeInGoal, shootingView } from '../../src/domain/football/shooting-view';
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

describe('the fixed view', () => {
  const ball = content.shotFrom;
  const ASPECTS = { pc: 1920 / 1080, upright: 390 / 844, sideways: 844 / 390 };

  /** Where a place of the training area is in the picture. */
  function inPicture(aspect: number, place: { x: number; y: number; z: number }) {
    const view = shootingView(ball, aspect);
    const down = place.y - view.y;
    const away = view.z - place.z;
    const forwards = away * Math.cos(view.pitch) + down * Math.sin(view.pitch);
    const upwards = down * Math.cos(view.pitch) - away * Math.sin(view.pitch);
    return {
      right: (place.x - view.x) / forwards / view.halfWidth,
      up: upwards / forwards / view.halfHeight,
    };
  }

  it.each(Object.entries(ASPECTS))('shows the goal and the ball completely: %s', (_name, aspect) => {
    const places = [-1, 1].flatMap((side) => [
      { x: side * GOAL.halfWidth, y: GOAL.height, z: 0 },
      { x: side * GOAL.halfWidth, y: 0, z: 0 },
      { x: ball.x + side * BALL_RADIUS, y: 0, z: ball.z + BALL_RADIUS },
    ]);
    for (const place of places) {
      const { right, up } = inPicture(aspect, place);
      expect(Math.abs(right)).toBeLessThan(0.97);
      expect(Math.abs(up)).toBeLessThan(0.97);
    }
  });

  it.each(Object.entries(ASPECTS))('finds the place behind a point of the picture: %s', (_name, aspect) => {
    for (const place of [
      { x: -2.5, y: 0.4 },
      { x: 3.1, y: 2.1 },
    ]) {
      const found = placeInGoal(shootingView(ball, aspect), inPicture(aspect, { ...place, z: 0 }));
      expect(found.x).toBeCloseTo(place.x);
      expect(found.y).toBeCloseTo(place.y);
    }
  });

  it('takes the nearest place inside the frame for a point beside the goal', () => {
    const { x, y } = placeInGoal(shootingView(ball, ASPECTS.pc), { right: 1, up: 1 });
    expect(x).toBeCloseTo(GOAL.halfWidth - 0.1);
    expect(y).toBeCloseTo(GOAL.height - 0.1);
  });
});

const standing = { x: 3, z: 12, pace: 0 };

describe('the training', () => {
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

  it('only practises alone as long as the player has not joined', () => {
    const { events } = practise(60, standing);
    expect(events).toEqual([]);
  });
});

/** Goes on until the ball lies ready and returns how long that took. */
function waitForBall(training: Training): number {
  let time = 0;
  for (; time < 20 && !training.canShoot; time += FRAME) training.update(FRAME, null);
  return time;
}

describe('playing along', () => {
  /** Share of goals when many shots go to places chosen by `target`. */
  function goalShare(target: () => { x: number; y: number }, shots = 1000): number {
    const training = new Training(content, repeatable());
    training.join();
    for (let shot = 0; shot < shots; shot++) {
      waitForBall(training);
      expect(training.shoot(target())).toBe(true);
      while (training.step === 'shot') training.update(FRAME, null);
    }
    const { tally } = training;
    expect(tally.shot).toBe(shots);
    expect(tally.goal + tally.save + tally.miss).toBe(shots);
    return tally.goal / shots;
  }

  it('lays the ball ready, and it waits there without an end', () => {
    const training = new Training(content, repeatable());
    for (let time = 0; time < 7.3; time += FRAME) training.update(FRAME, standing);
    training.join();
    expect(training.shoot({ x: 0, y: 1 })).toBe(false);
    expect(waitForBall(training)).toBeLessThan(4);
    expect(training.ball.place).toMatchObject(content.shotFrom);
    for (let time = 0; time < 120; time += FRAME) training.update(FRAME, null);
    expect(training.canShoot).toBe(true);
    expect(training.tally.shot).toBe(0);
  });

  it('has the next ball ready within four seconds after every shot', () => {
    const training = new Training(content, repeatable());
    training.join();
    const random = repeatable(3);
    for (let shot = 0; shot < 60; shot++) {
      waitForBall(training);
      training.shoot({ x: (random() - 0.5) * 7, y: random() * 2.3 + 0.1 });
      expect(waitForBall(training)).toBeLessThan(4);
    }
  });

  it('lets 50 to 75 % of the shots in, most of them in the corners', () => {
    const random = repeatable(11);
    const anywhere = goalShare(() => ({ x: (random() - 0.5) * 7, y: 0.15 + random() * 2.15 }));
    expect(anywhere).toBeGreaterThan(0.5);
    expect(anywhere).toBeLessThan(0.75);
    const middle = goalShare(() => ({ x: 0, y: 1 }), 300);
    const corner = goalShare(() => ({ x: 3.3, y: 2.1 }), 300);
    expect(middle).toBeLessThan(0.5);
    expect(corner).toBeGreaterThan(0.75);
  });
});

describe('the end of playing along', () => {
  it('goes back to practising alone after the end', () => {
    const training = new Training(content, repeatable());
    training.join();
    waitForBall(training);
    training.leave();
    expect(training.canShoot).toBe(false);
    for (let time = 0; time < 60; time += FRAME) training.update(FRAME, standing);
    expect(training.tally.passToPlayer).toBe(1);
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
