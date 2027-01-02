import { Group, type Mesh } from 'three';
import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/campus-people.json';
import voices from '../../src/content/2027/voices.json';
import { campusPeople } from '../../src/content/schemas/campus-people';
import { stageFrame, stageObstacles, stageTurn, turnToPlayer } from '../../src/domain/people/seminar-stage';
import { silentReadingSeconds, TalkRound, type Talker } from '../../src/domain/people/talk-round';
import { Seminar, type SeminarWorld } from '../../src/app/people/seminar';
import { createSeminarFigures } from '../../src/world/people/seminar/seminar-figure';
import { SEMINAR_LOOKS } from '../../src/world/people/seminar/looks';
import { SEMINAR_MOVES } from '../../src/world/people/seminar/moves';

const { stage, people } = campusPeople.parse(content);
const HERE = { x: 0, z: 0 };

interface Member extends Talker {
  name: string;
}

const member = (name: string, x: number, isMainRole = true): Member => ({
  name,
  place: { x, z: 0 },
  isMainRole,
  isAway: false,
  lines: [1, 2].map((number) => ({ voice: `${name}_${number}`, text: `${name} ${number}` })),
});

/** A round whose random numbers are all the same, already awake since 0. */
function roundOf(members: Member[], chance = 0.5) {
  const round = new TalkRound(members, () => chance);
  round.wake(0);
  return round;
}

/** Lets somebody speak for a second; returns the voice and when it was over. */
function speakOnce(round: TalkRound<Member>, now: number, listener = HERE) {
  const speech = round.startNext(now, listener);
  if (!speech) return null;
  round.hear(speech, now, 1);
  round.finish(now + 1001);
  return speech.line.voice;
}

describe('round of talkers', () => {
  test('the first line comes half a second after the player', () => {
    const round = roundOf([member('a', 1)]);
    expect(round.startNext(500, HERE)).toBeNull();
    expect(round.startNext(501, HERE)?.line.text).toBe('a 1');
  });

  test('the main roles speak in turn and go through their lines', () => {
    const round = roundOf([member('a', 1), member('b', 2), member('c', 3)]);
    const spoken = Array.from({ length: 7 }, (_, i) => speakOnce(round, 1000 + i * 5000));
    expect(spoken).toEqual(['a_1', 'b_1', 'c_1', 'a_2', 'b_2', 'c_2', 'a_1']);
  });

  test('nobody speaks twice in a row, not even when alone', () => {
    const round = roundOf([member('a', 1)]);
    expect(speakOnce(round, 1000)).toBe('a_1');
    expect(speakOnce(round, 9000)).toBeNull();
  });

  test('nobody interrupts, and there is a pause afterwards', () => {
    const round = roundOf([member('a', 1), member('b', 2)]);
    const speech = round.startNext(1000, HERE);
    if (!speech) throw new Error('nobody speaks');
    round.hear(speech, 1000, 2);
    expect(round.startNext(2900, HERE)).toBeNull();
    round.finish(3000);
    expect(round.speech).toBe(speech);
    round.finish(3001);
    expect(round.speech).toBeNull();
    expect(round.startNext(3001 + 1100 + 650, HERE)).toBeNull();
    expect(round.startNext(3001 + 1100 + 651, HERE)?.speaker.name).toBe('b');
  });

  test('main roles are heard up to 17 m, others up to 7.5 m, who is away never', () => {
    expect(speakOnce(roundOf([member('a', 16.9)]), 1000)).toBe('a_1');
    expect(speakOnce(roundOf([member('a', 17.1)]), 1000)).toBeNull();
    expect(speakOnce(roundOf([member('s', 7.4, false)]), 1000)).toBe('s_1');
    expect(speakOnce(roundOf([member('s', 7.6, false)]), 1000)).toBeNull();
    expect(speakOnce(roundOf([{ ...member('a', 1), isAway: true }]), 1000)).toBeNull();
  });

  test('others speak mostly when the player stands beside them', () => {
    const members = [member('a', 10), member('s', 4, false)];
    expect(speakOnce(roundOf(members, 0.69), 1000)).toBe('s_1');
    expect(speakOnce(roundOf(members, 0.7), 1000)).toBe('a_1');
    expect(speakOnce(roundOf([member('a', 10), member('s', 5.1, false)], 0.1), 1000)).toBe('a_1');
  });
});

describe('round of talkers when something goes wrong', () => {
  test('a voice that loads too late is not shown any more', () => {
    const round = roundOf([member('a', 1), member('b', 2)]);
    const late = round.startNext(1000, HERE);
    if (!late) throw new Error('nobody speaks');
    round.interrupt(1100);
    expect(round.startNext(1800, HERE)).toBeNull();
    const next = round.startNext(1801, HERE);
    round.hear(late, 1900, 9);
    round.drop(late, 1900);
    expect(late.isHeard).toBe(false);
    expect(round.speech).toBe(next);
  });

  test('a voice that never loads blocks the round for six seconds at most', () => {
    const round = roundOf([member('a', 1)]);
    round.startNext(1000, HERE);
    round.finish(7000);
    expect(round.speech).not.toBeNull();
    round.finish(7001);
    expect(round.speech).toBeNull();
  });

  test('without a free bubble the next try comes after 0.9 s', () => {
    const round = roundOf([member('a', 1)]);
    const speech = round.startNext(1000, HERE);
    if (!speech) throw new Error('nobody speaks');
    round.drop(speech, 1000);
    expect(round.startNext(1900, HERE)).toBeNull();
    expect(round.startNext(1901, HERE)?.line.voice).toBe('a_2');
  });

  test('a line without a voice stays long enough to be read', () => {
    expect(silentReadingSeconds('x'.repeat(40))).toBeCloseTo(3.5);
  });
});

describe('stage of the seminar', () => {
  test('stands on the terrace of the university', () => {
    const { x, z } = stageFrame(stage).pointAt(stage.lectern.along, stage.lectern.across);
    expect([x, z]).toEqual([expect.closeTo(-169.05, 2), expect.closeTo(-777.52, 2)]);
    const turn = stageTurn(stage);
    const ahead = stageFrame(stage).pointAt(0, 1);
    expect(Math.sin(turn)).toBeCloseTo(ahead.x - stage.origin.x, 2);
    expect(Math.cos(turn)).toBeCloseTo(ahead.z - stage.origin.z, 2);
  });

  test('furniture and people are in the way', () => {
    const obstacles = stageObstacles(stage, people);
    expect(obstacles.map(({ radius }) => radius)).toEqual([
      0.4, 0.35, 0.3, 0.5, 0.3, 0.3, 0.3, 0.42, 0.3, 0.3, 0.3,
    ]);
    const [, , left, middle, right] = obstacles;
    if (!left || !middle || !right) throw new Error('the screen is missing');
    expect(Math.hypot(left.place.x - right.place.x, left.place.z - right.place.z)).toBeCloseTo(2.2, 1);
    expect(left.place.x + right.place.x).toBeCloseTo(2 * middle.place.x);
  });

  test('people turn to a player within 9 m, the short way round', () => {
    expect(turnToPlayer(HERE, 3, { x: -0.5, z: -5 })).toBeCloseTo(0.2413, 3);
    expect(turnToPlayer(HERE, 0, { x: 9.1, z: 0 })).toBe(0);
  });

  test('every line has the voice that the list of voices names', () => {
    const list: Record<string, string> = voices;
    for (const { voice, text } of people.flatMap(({ lines }) => lines)) expect(list[text], text).toBe(voice);
  });
});

/** The seminar in an empty world: one clock, one player, silent voices. */
function startSeminar(changes: Partial<SeminarWorld> = {}) {
  const frame = stageFrame(stage);
  const game = {
    now: 1000,
    player: frame.pointAt(-12, 7),
    isCovered: false,
    spoken: [] as string[],
    bubble: { d: {} as HTMLElement, p: null, end: 0 } as ReturnType<SeminarWorld['bubbles']>[number],
  };
  const seminar = new Seminar(people, stage, {
    hasDetail: true,
    now: () => game.now,
    player: () => game.player,
    camera: () => ({ x: game.player.x + 1, z: game.player.z + 1 }),
    groundAt: () => 70,
    isStageLoaded: () => true,
    isCovered: () => game.isCovered,
    createFigure: createSeminarFigures({
      hasDetail: false,
      addToScene: () => undefined,
      addShadow: () => undefined,
    }),
    bubbles: () => [game.bubble],
    showBubble: (owner) => (game.bubble.p ??= owner),
    loadVoice: () => undefined,
    sayVoice: (voice) => {
      game.spoken.push(voice);
      return Promise.resolve(2);
    },
    random: () => 0.5,
    ...changes,
  });
  const run = async (seconds: number) => {
    for (let time = 0; time < seconds; time += 0.05) {
      game.now += 50;
      if (game.now > game.bubble.end) game.bubble.p = null;
      seminar.update(0.05);
      await Promise.resolve();
      await Promise.resolve();
    }
  };
  return { seminar, game, run, frame };
}

describe('seminar', () => {
  test('the three main roles welcome the player in turn', async () => {
    const { game, run, seminar } = startSeminar();
    await run(12);
    expect(game.spoken.slice(0, 3)).toEqual(['sales_1', 'm_6', 'jakob_1']);
    expect(seminar.figures.every(({ group }) => group.visible)).toBe(true);
  });

  test('the called sales guy disappears, is silent and comes back', async () => {
    const { game, run, seminar } = startSeminar();
    await run(1);
    expect(seminar.speaker).toBe(seminar.figures[0]);
    seminar.setAway('sales', true);
    expect(seminar.speaker).toBeNull();
    expect(game.bubble.end).toBe(0);
    await run(20);
    expect(game.spoken.slice(1).some((voice) => voice.startsWith('sales'))).toBe(false);
    expect(seminar.figures[0]?.group.visible).toBe(false);
    seminar.setAway('sales', false);
    await run(20);
    expect(seminar.figures[0]?.group.visible).toBe(true);
    expect(game.spoken).toContain('sales_2');
  });

  test('a window of the game silences everybody', async () => {
    const { game, run, seminar } = startSeminar();
    await run(1);
    game.isCovered = true;
    await run(10);
    expect(seminar.speaker).toBeNull();
    expect(game.spoken).toHaveLength(1);
  });

  test('nobody is built far away, all are hidden when the player leaves', async () => {
    const { game, run, seminar, frame } = startSeminar();
    game.player = frame.pointAt(-12, 117);
    await run(1);
    expect(seminar.figures).toHaveLength(0);
    game.player = frame.pointAt(-12, 7);
    await run(1);
    seminar.setAway('sales', true);
    game.player = frame.pointAt(-12, 117);
    await run(1);
    expect(seminar.figures).toHaveLength(6);
    expect(seminar.figures.some(({ group }) => group.visible)).toBe(false);
  });

  test('weak devices leave one student out', async () => {
    const { run, seminar } = startSeminar({ hasDetail: false });
    await run(1);
    expect(seminar.figures).toHaveLength(5);
  });

  test('another stage takes the same people', () => {
    const hall = { ...stage, origin: { x: 500, z: 300 }, direction: { x: 1, z: 0 } };
    const world = {} as SeminarWorld;
    const place = new Seminar(people, hall, world).placeOf('lecturer');
    expect(place).toEqual({ x: 488, z: 304.1 });
  });
});

describe('figures of the seminar', () => {
  test('only the main roles move their mouths, and only while talking', () => {
    const create = createSeminarFigures({
      hasDetail: false,
      addToScene: () => undefined,
      addShadow: () => undefined,
    });
    const meshesOf = (group: Group) => {
      const head = group.children.find((child) => child instanceof Group);
      return (head?.children ?? []) as Mesh[];
    };
    const moment = { facing: 0, turnToPlayer: 3, isPlayerClose: false, time: 0.1, seconds: 0 };
    const lecturer = create(SEMINAR_LOOKS.lecturer);
    const mouth = meshesOf(lecturer.group).at(-1);
    lecturer.update({ ...moment, at: [1, 2, 3], isTalking: true });
    expect(mouth?.visible).toBe(true);
    lecturer.update({ ...moment, at: [1, 2, 3], isTalking: false });
    expect(mouth?.visible).toBe(false);
    expect(lecturer.group.position.toArray()).toEqual([1, 2, 3]);
    for (let i = 0; i < 200; i++)
      lecturer.update({ ...moment, seconds: 0.05, at: [1, 2, 3], isTalking: false });
    expect(lecturer.group.rotation.y).toBeCloseTo(0.35);
  });

  test('a student with a laptop holds it still', () => {
    const moment = { time: 3, loudness: 1, phase: 1, hasLaptop: true };
    expect(SEMINAR_MOVES.student(moment).arms[1]).toEqual([-0.25, 0.06, -0.25, -1.35]);
  });
});
