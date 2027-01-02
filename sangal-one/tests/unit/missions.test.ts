import { expect, test } from 'vitest';
import { MissionMemory } from '../../src/app/missions/mission-memory';
import content from '../../src/content/2027/missions.json';
import football from '../../src/content/2027/football.json';
import { missions as schema } from '../../src/content/schemas/missions';
import { PitchFrame } from '../../src/domain/football/pitch-frame';
import { MissionLog, type MissionProgress } from '../../src/domain/missions/mission-log';

const real = schema.parse(content);
const FRESH: MissionProgress = { done: [], running: null };
const FAR = { x: 9000, z: 9000 };

/** Another mission made of the same kinds of steps: only content, no program code. */
const invented = schema.parse({
  labels: real.labels,
  places: {
    well: { name: 'Brunne', x: 10, z: 0, direct: { x: 12, z: 0, angle: 0 } },
    wall: { name: 'Muur', x: 200, z: 0, direct: { x: 200, z: 5, angle: 0 } },
  },
  missions: [
    {
      id: 'wallBall',
      title: 'Bäll a d Muur',
      from: 'Öpper',
      task: 'Hol de Ball und triff d Muur.',
      steps: [
        { id: 'fetch', type: 'goTo', hint: 'Zum Brunne', place: 'well', radius: 5 },
        { id: 'carry', type: 'goTo', hint: 'Zur Muur', place: 'wall', radius: 8 },
        {
          id: 'hit',
          type: 'miniGame',
          hint: 'Triff!',
          place: 'wall',
          game: 'football',
          tries: 2,
          goal: 2,
          score: '{hits} Träffer, {tries}/{of}',
        },
      ],
      completion: 'Super!',
    },
  ],
});

function createLog(from = real, progress = FRESH) {
  const kept: MissionProgress[] = [];
  const log = new MissionLog(from, progress, (next) => kept.push(next));
  return { log, kept };
}

test('a mission starts open, runs after the start and can be stopped at no cost', () => {
  const { log } = createLog();
  const [mission] = log.missions;
  if (!mission) throw new Error('No mission');
  expect(log.stateOf(mission)).toBe('open');
  log.start(mission.id);
  expect(log.stateOf(mission)).toBe('running');
  log.stop();
  expect(log.stateOf(mission)).toBe('open');
  expect(log.target).toBeNull();
});

test('the training is done after three goals, a missed round loses nothing', () => {
  const { log, kept } = createLog();
  const mission = log.missionWith('football');
  if (!mission) throw new Error('No mission');
  log.start(mission.id);
  expect(log.arrive(FAR)).toBe(false);
  expect(log.scoreText('football')).toBeNull();
  expect(log.arrive(real.places.espenmoos ?? FAR)).toBe(true);
  for (let pass = 1; pass <= 5; pass++) log.countTry('football');
  log.countHit('football');
  log.countHit('football');
  expect(log.scoreText('football')).toBe('2 Tore, 5 von 5 Zuspiel');
  log.countTry('football');
  expect(log.scoreText('football')).toBe('2 Tore, 1 von 5 Zuspiel');
  expect(log.countHit('football')).toBe(mission);
  expect(log.stateOf(mission)).toBe('done');
  expect(kept.at(-1)).toEqual({ done: [mission.id], running: null });
});

test('a finished mission can be played again and stays done when it is stopped', () => {
  const { log } = createLog(real, { done: ['trialTraining'], running: null });
  const [mission] = log.missions;
  if (!mission) throw new Error('No mission');
  log.start(mission.id);
  expect(log.stateOf(mission)).toBe('running');
  log.stop();
  expect(log.stateOf(mission)).toBe('done');
});

test('an invented mission of the same kinds of steps runs without program code', () => {
  const { log } = createLog(invented);
  log.start('wallBall');
  expect(log.target?.name).toBe('Brunne');
  expect(log.arrive({ x: 12, z: 0 })).toBe(true);
  expect(log.target?.name).toBe('Muur');
  expect(log.countHit('football')).toBeNull();
  expect(log.arrive({ x: 195, z: 0 })).toBe(true);
  log.countTry('football');
  log.countHit('football');
  expect(log.scoreText('football')).toBe('1 Träffer, 1/2');
  expect(log.countHit('football')?.completion).toBe('Super!');
});

test('«Direkt hin» ends so near to Barnetta that the player is asked at once', () => {
  const { direct } = real.places.espenmoos ?? { direct: FAR };
  const passer = new PitchFrame(football.goal, football.goal.facing).toWorld(football.passer);
  expect(Math.hypot(direct.x - passer.x, direct.z - passer.z)).toBeLessThan(14.5);
});

test('only games that exist are played', () => {
  const games = real.missions.flatMap(({ steps }) =>
    steps.flatMap((step) => (step.type === 'miniGame' ? [step.game] : [])),
  );
  expect(new Set(games)).toEqual(new Set(['football']));
});

test('a step to an unknown place is reported', () => {
  expect(schema.safeParse({ ...invented, places: {} }).success).toBe(false);
});

test('the progress survives a reload, unreadable or unknown progress does no harm', () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  };
  const memory = new MissionMemory(storage);
  expect(memory.read()).toEqual(FRESH);
  const log = new MissionLog(real, memory.read(), (progress) => {
    memory.keep(progress);
  });
  log.start('trialTraining');
  expect(new MissionLog(real, memory.read(), () => undefined).running?.id).toBe('trialTraining');
  store.set('sangal.missions', '{broken');
  expect(memory.read()).toEqual(FRESH);
  expect(createLog(real, { done: [], running: 'gone' }).log.running).toBeNull();
});
