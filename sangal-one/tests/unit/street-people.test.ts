import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/street-people.json';
import talk from '../../src/content/2027/talk.json';
import voices from '../../src/content/2027/voices.json';
import { schemas } from '../../src/content/schemas';
import { AskingMan, type ManWorld } from '../../src/domain/people/asking-man';
import type { VehicleBody } from '../../src/domain/people/bystander';
import { addObstacles, lookUpAngle, stoolPlace } from '../../src/domain/people/pipo-place';
import { PipoRules, type PipoView } from '../../src/domain/people/pipo-rules';
import { resetStandIn } from '../../src/domain/people/stand-in';
import { createRandom } from '../../src/shared/random';

const STEP = 0.1;
const lines = schemas.talk.parse(talk).pipo;
const { area } = content.askingMan;

const view = (over: Partial<PipoView> = {}): PipoView => ({
  distance: 8,
  towardsPlayer: 1,
  isSameLevel: true,
  isSoundReady: true,
  isHelloHeld: false,
  helicopter: null,
  ...over,
});

function createPipo() {
  const said: string[] = [];
  const rules = new PipoRules(-1.7, lines, createRandom(5), ({ text }) => said.push(text));
  const run = (seconds: number, over: Partial<PipoView> = {}) => {
    let facing = 0;
    for (let i = 0; i < Math.round(seconds / STEP); i++) facing = rules.step(view(over), STEP);
    return facing;
  };
  return { rules, said, run };
}

describe('Pipo at the start of the game', () => {
  test('waves and says the greeting, without the usual call on top', () => {
    const { rules, said, run } = createPipo();
    run(3, { isHelloHeld: true });
    rules.greetStart({ text: 'Hoi mitenand', sound: 'h o i' });
    expect(rules.mode).toBe('greet');
    run(40, { isHelloHeld: true });
    run(3);
    expect(said).toContain('Hoi mitenand');
    expect(said).not.toContain(lines.hello.text);
  });
});

describe('Pipo', () => {
  const hello = lines.hello.text;

  test('greets somebody who comes near and looks at them', () => {
    const { rules, said, run } = createPipo();
    run(1, { distance: 17 });
    expect(said).toEqual([]);
    expect(run(1, { distance: 15 })).toBe(1);
    expect(said).toEqual([hello]);
    expect(rules.mode).toBe('greet');
  });

  test('greets again only after the player was away for a while', () => {
    const { said, run } = createPipo();
    const greetings = () => said.filter((text) => text === hello).length;
    run(5);
    run(3, { distance: 30 });
    run(1);
    expect(greetings()).toBe(1);
  });

  test('does not greet again when the player only steps back a little', () => {
    const { said, run } = createPipo();
    run(12);
    run(3, { distance: 18 });
    run(3);
    expect(said.filter((text) => text === hello)).toHaveLength(1);
  });

  test('greets again after the next visit', () => {
    const { said, run } = createPipo();
    run(1);
    run(11, { distance: 21 });
    run(1);
    expect(said).toEqual([hello, hello]);
  });

  test('does not call to another level and waits for the sound, but not for ever', () => {
    const upstairs = createPipo();
    upstairs.run(60, { isSameLevel: false });
    expect(upstairs.said).toEqual([]);
    const silent = createPipo();
    silent.run(19.5, { isSoundReady: false });
    expect(silent.said).not.toContain(hello);
    silent.run(1, { isSoundReady: false });
    expect(silent.said).toContain(hello);
  });

  test('chats with a pause of at least 13 seconds and does not repeat the greeting', () => {
    const { said, run } = createPipo();
    run(12);
    expect(said).toHaveLength(1);
    run(120);
    expect(said.length).toBeGreaterThan(4);
    expect(said.length).toBeLessThan(11);
    const chat = lines.chat.map(({ text }) => text);
    expect(said.slice(1).every((text) => chat.includes(text))).toBe(true);
  });
});

describe('Pipo and the helicopter', () => {
  test('cheers, points and takes photos while the helicopter flies', () => {
    const { rules, said, run } = createPipo();
    const modes: string[] = [];
    for (let i = 0; i < 110; i++) {
      expect(run(STEP, { helicopter: 2.5, distance: 40 })).toBe(2.5);
      if (modes.at(-1) !== rules.mode) modes.push(rules.mode);
    }
    expect(modes).toEqual(['cheer', 'point', 'photo', 'cheer']);
    expect(said[0]).toBe(lines.cheer.text);
  });

  test('does not shout at somebody far away when the helicopter flies', () => {
    const { said, run } = createPipo();
    run(30, { helicopter: 1, distance: 61 });
    expect(said).toEqual([]);
  });

  test('the camera clicks only at his eyes and not in every picture', () => {
    const { rules, run } = createPipo();
    while (rules.mode !== 'photo') run(STEP, { helicopter: 1 });
    run(0.5, { helicopter: 1 });
    expect(rules.takesPhoto(1), 'not at once').toBe(false);
    run(0.5, { helicopter: 1 });
    expect(rules.takesPhoto(0.5)).toBe(false);
    expect(rules.takesPhoto(1)).toBe(true);
    expect(rules.takesPhoto(1)).toBe(false);
  });
});

describe('the place of Pipo', () => {
  test('his stool stands 0.83 metres beside him, whichever way he looks', () => {
    for (const facing of [0, -1.7, 2.3]) {
      const stool = stoolPlace({ x: 10, z: 20 }, facing);
      expect(Math.hypot(stool.x - 10, stool.z - 20)).toBeCloseTo(0.826, 2);
    }
    expect(stoolPlace({ x: 0, z: 0 }, 0)).toEqual({ x: 0.82, z: -0.1 });
  });

  test('vehicles see him in the grid of free distances', () => {
    const grid = { x: 0, z: 0, s: 0.5, w: 60, h: 60, d: new Float32Array(3600).fill(3) };
    addObstacles(grid, { x: 15, z: 15 }, [{ x: 15, z: 15, radius: 0.5 }]);
    const at = (column: number, row: number) => grid.d[row * 60 + column];
    expect(at(30, 30)).toBe(0);
    expect(at(33, 30)).toBeCloseTo(Math.hypot(1.75, 0.25) - 0.5, 5);
    expect(at(41, 30)).toBe(3);
  });

  test('looks up no steeper than his neck allows', () => {
    expect(lookUpAngle({ x: 0, y: 1, z: 0 }, { x: 10, y: 12.5, z: 0 })).toBeCloseTo(Math.PI / 4);
    expect(lookUpAngle({ x: 0, y: 0, z: 0 }, { x: 1, y: 90, z: 0 })).toBe(1.1);
  });
});

const distanceToVehicle = (vehicle: VehicleBody, x: number, z: number) =>
  Math.hypot(vehicle.x - x, vehicle.z - z) - 2;

function createMan(over: Partial<ManWorld> = {}) {
  const player = { x: 0, z: 0, heading: 0, speed: 0, isDriving: false };
  const said: string[] = [];
  const passers: ReturnType<ManWorld['passers']> = [];
  const counts = { coins: 0, steps: 0 };
  let isOpen = false;
  const world: ManWorld = {
    clearanceAt: () => 3,
    vehicles: () => [],
    distanceToVehicle,
    area,
    player: () => player,
    isSeen: () => false,
    passers: () => passers,
    random: createRandom(11),
    isCovered: () => false,
    isPlayerOnGround: () => true,
    groundAt: () => 2,
    say: (line) => said.push(line),
    setQuestionOpen: (isNowOpen) => (isOpen = isNowOpen),
    takeCoin: () => counts.coins++,
    footstep: () => counts.steps++,
    hide: () => undefined,
    ...over,
  };
  const man = new AskingMan(world, { group: { visible: true, position: { x: 0, z: 0 } } });
  const run = (seconds: number, isDone = () => false) => {
    for (let i = 0; i < Math.round(seconds / STEP) && !isDone(); i++) man.step(STEP);
  };
  const runUntil = (state: AskingMan['state']) => {
    run(200, () => man.state === state);
    expect(man.state).toBe(state);
  };
  return { man, player, said, passers, counts, run, runUntil, isOpen: () => isOpen };
}

const distanceOf = ({ man, player }: ReturnType<typeof createMan>) =>
  Math.hypot(man.x - player.x, man.z - player.z);

describe('the man who asks for a franc', () => {
  test('comes after two minutes, out of sight and about 20 metres away', () => {
    const scene = createMan();
    scene.run(119);
    expect(scene.man.state).toBe('away');
    scene.runUntil('coming');
    expect(distanceOf(scene)).toBeGreaterThan(18);
    expect(distanceOf(scene)).toBeLessThan(27);
    expect(scene.passers).toEqual([scene.man.standIn]);
  });

  test.each([
    ['everything is in sight', { isSeen: () => true }, {}],
    ['only places close by are free', { clearanceAt: (x: number, z: number) => 15 - Math.hypot(x, z) }, {}],
    ['the player is on a bridge', { isPlayerOnGround: () => false }, {}],
    ['a menu is open', { isCovered: () => true }, {}],
    ['the player drives', {}, { isDriving: true }],
    ['the player is outside the old town', {}, { x: area.maxX + 1 }],
  ])('does not come when %s', (_, world, player) => {
    const scene = createMan(world);
    Object.assign(scene.player, player);
    scene.run(130);
    expect(scene.man.state).toBe('away');
    expect(scene.passers).toEqual([]);
  });

  test('walks up to the player, asks and keeps his distance', () => {
    const scene = createMan();
    scene.man.appear();
    scene.runUntil('asking');
    expect(scene.said).toEqual(['ask']);
    expect(scene.counts.steps).toBeGreaterThan(10);
    scene.run(1);
    expect(scene.isOpen()).toBe(true);
    expect(distanceOf(scene)).toBeGreaterThan(1.1);
  });

  test('takes the coin, thanks and leaves', () => {
    const scene = createMan();
    scene.man.appear();
    scene.runUntil('asking');
    scene.man.answer(true);
    expect(scene.isOpen()).toBe(false);
    expect(scene.counts.coins).toBe(1);
    expect(scene.said).toEqual(['ask', 'thanks']);
    scene.man.answer(true);
    expect(scene.counts.coins, 'one coin is enough').toBe(1);
    scene.run(2.5);
    expect(scene.man.state).toBe('thanking');
    scene.runUntil('leaving');
    scene.runUntil('away');
    expect(distanceOf(scene)).toBeGreaterThan(13);
    expect(scene.passers).toEqual([]);
  });
});

describe('the man without a coin', () => {
  test('wishes a nice day without a coin, also when the player just walks away', () => {
    const scene = createMan();
    scene.man.appear();
    scene.runUntil('asking');
    scene.player.x += 7;
    scene.run(0.2);
    expect(scene.man.state).toBe('greeting');
    expect(scene.said).toEqual(['ask', 'refused']);
    expect(scene.counts.coins).toBe(0);
  });

  test('does not wait longer than 25 seconds for an answer', () => {
    const scene = createMan();
    scene.man.appear();
    scene.runUntil('asking');
    scene.run(24);
    expect(scene.man.state).toBe('asking');
    scene.run(1.5);
    expect(scene.man.state).toBe('greeting');
  });

  test('gives up when the player drives away and comes back after 90 seconds', () => {
    const scene = createMan();
    scene.man.appear();
    scene.player.isDriving = true;
    scene.run(0.2);
    expect(scene.man.state).toBe('leaving');
    scene.runUntil('away');
    scene.player.isDriving = false;
    scene.run(89);
    expect(scene.man.state).toBe('away');
    scene.run(2);
    expect(scene.man.state).toBe('coming');
  });

  test('stays away for at least four minutes', () => {
    const scene = createMan({ random: () => 0 });
    scene.man.vanish();
    scene.run(239);
    expect(scene.man.state).toBe('away');
    scene.run(2);
    expect(scene.man.state).toBe('coming');
  });

  test('is pushed aside by vehicles, and is gone when one throws him over', () => {
    const scene = createMan();
    scene.man.appear();
    const { x } = scene.man;
    scene.man.standIn.ox = 0.5;
    scene.man.step(0);
    expect(scene.man.x).toBe(x + 0.5);
    expect(scene.man.standIn.ox).toBe(0);
    scene.man.standIn.home = [1, 2];
    scene.man.step(STEP);
    expect(scene.man.state).toBe('away');
  });
});

test('the stand-in forgets everything that happened to it', () => {
  const standIn = resetStandIn({ name: 'kept', ox: 4, waits: true }, 3, 4);
  expect(standIn).toMatchObject({ name: 'kept', X: 3, Z: 4, U: 3, V: 4, ox: 0, waits: false, home: null });
});

test('each line of the man has a recording', () => {
  for (const { text } of Object.values(content.askingMan.lines)) expect(voices).toHaveProperty([text]);
});
