import { existsSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import content from '../../src/content/2027/pipo-greeting.json';
import voices from '../../src/content/2027/voices.json';
import { schemas } from '../../src/content/schemas';
import { StartGreeting } from '../../src/domain/people/start-greeting';

const STEP = 0.1;

function createGreeting() {
  let count = 0;
  const greeting = new StartGreeting(() => count++);
  return { greeting, count: () => count };
}

describe('greeting at the start', () => {
  test('has its recording', () => {
    const { text, voice } = schemas['pipo-greeting'].parse(content);
    expect(voices).toHaveProperty([text], voice);
    expect(existsSync(`public/assets/voices/${voice}.mp3`), voice).toBe(true);
  });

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
