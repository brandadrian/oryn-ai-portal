import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/market-callers.json';
import mustard from '../../src/content/2027/mustard.json';
import streetPeople from '../../src/content/2027/street-people.json';
import { schemas } from '../../src/content/schemas';
import { ChestnutBag, type BuyerView } from '../../src/domain/people/chestnut-bag';
import { MarketCaller } from '../../src/domain/people/market-caller';
import { StartGreeting } from '../../src/domain/people/start-greeting';

const callers = schemas['market-callers'].parse(content);
const STEP = 0.1;

function run(seconds: number, step: () => void) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) step();
}

function createCaller() {
  const calls: number[] = [];
  const caller = new MarketCaller({
    calls: 3,
    range: 20,
    pause: [10, 10],
    random: () => 0,
    call: (index) => calls.push(index),
  });
  const walk = (seconds: number, distance: number, canCall = true) => {
    run(seconds, () => {
      caller.update({ distance, canCall }, STEP);
    });
  };
  return { calls, walk };
}

describe('market callers', () => {
  test('are only heard near and with pauses', () => {
    const { calls, walk } = createCaller();
    walk(60, 21);
    expect(calls).toEqual([]);
    walk(9, 5);
    expect(calls).toEqual([0]);
  });

  test('use the three intonations in turn', () => {
    const { calls, walk } = createCaller();
    walk(35, 5);
    expect(calls).toEqual([0, 1, 2, 0]);
  });

  test('wait while somebody else speaks', () => {
    const { calls, walk } = createCaller();
    walk(5, 5, false);
    expect(calls).toEqual([]);
    walk(0.2, 5);
    expect(calls).toEqual([0]);
  });

  test('the crier calls nothing but «Rohner Magebrot!», every recording is there', () => {
    expect(new Set(callers.magenbrot.calls.map(({ text }) => text))).toEqual(new Set(['Rohner Magebrot!']));
    const voices = [...callers.magenbrot.calls, ...callers.maroni.calls, callers.greeting];
    for (const { voice } of voices) expect(existsSync(`public/assets/voices/${voice}.mp3`), voice).toBe(true);
    expect(new Set(callers.magenbrot.calls.map(({ voice }) => voice)).size).toBe(3);
  });

  test('stand apart from the other figures and stalls', () => {
    const others = [...mustard.stands, ...streetPeople.pipo.places];
    for (const stall of [callers.magenbrot, callers.maroni])
      for (const other of others) expect(Math.hypot(stall.x - other.x, stall.z - other.z)).toBeGreaterThan(5);
  });
});

describe('chestnut bag', () => {
  const atCounter: BuyerView = { distance: 1, isDriving: false, isBusy: false };

  test('is bought at the counter only', () => {
    const bag = new ChestnutBag();
    expect(bag.canBuy(atCounter)).toBe(true);
    expect(bag.canBuy({ ...atCounter, distance: 3 })).toBe(false);
    expect(bag.canBuy({ ...atCounter, isDriving: true })).toBe(false);
    expect(bag.canBuy({ ...atCounter, isBusy: true })).toBe(false);
  });

  test('is eaten for a while, the next one a little later', () => {
    const bag = new ChestnutBag();
    bag.buy();
    expect([bag.isEating, bag.canBuy(atCounter)]).toEqual([true, false]);
    bag.update(9, false);
    expect(bag.canBuy(atCounter)).toBe(true);
    bag.update(30, false);
    expect(bag.isEating).toBe(false);
  });

  test('is put away in a vehicle', () => {
    const bag = new ChestnutBag();
    bag.buy();
    bag.update(STEP, true);
    expect(bag.isEating).toBe(false);
  });
});

describe('greeting at the start', () => {
  function createGreeting() {
    let count = 0;
    const greeting = new StartGreeting(() => count++);
    return { greeting, count: () => count };
  }

  test('comes once per start, as soon as it can be heard', () => {
    const { greeting, count } = createGreeting();
    greeting.update(true, STEP);
    expect(count()).toBe(0);
    greeting.start();
    greeting.update(false, STEP);
    expect([count(), greeting.holdsHello]).toEqual([0, true]);
    greeting.update(true, STEP);
    greeting.update(true, STEP);
    expect(count()).toBe(1);
  });

  test('comes again when the game is started again from the start screen', () => {
    const { greeting, count } = createGreeting();
    for (const starts of [1, 2]) {
      greeting.start();
      greeting.update(true, STEP);
      expect(count()).toBe(starts);
    }
  });

  test('keeps the usual call back for a while', () => {
    const { greeting } = createGreeting();
    greeting.start();
    greeting.update(true, STEP);
    greeting.update(true, 29);
    expect(greeting.holdsHello).toBe(true);
    greeting.update(true, 2);
    expect(greeting.holdsHello).toBe(false);
  });
});
