import { expect, test } from 'vitest';
import { SoundMemory } from '../../src/app/audio/sound-memory';

const USUAL = { all: 70, sfx: 70, radio: 70 };

function createStore(entries: Record<string, string> = {}) {
  const store = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

test('the first visit has sound, usual volumes and the first station', () => {
  const memory = new SoundMemory(createStore());
  expect(memory.isOn).toBe(true);
  expect(memory.volumes(USUAL)).toEqual(USUAL);
  expect(memory.station(6)).toBe(1);
});

test('reads what earlier versions of the game stored', () => {
  const stored = { 'sangal.ton': 'aus', 'sangal.laut': '{"radio":20}', 'sangal.radio': '0' };
  const memory = new SoundMemory(createStore(stored));
  expect(memory.isOn).toBe(false);
  expect(memory.volumes(USUAL)).toEqual({ ...USUAL, radio: 20 });
  expect(memory.station(6)).toBe(0);
});

test('keeps the settings for the next visit', () => {
  const store = createStore();
  const memory = new SoundMemory(store);
  memory.isOn = false;
  memory.keepVolumes({ all: 10, sfx: 20, radio: 30 });
  memory.keepStation(4);
  const next = new SoundMemory(store);
  expect(next.isOn).toBe(false);
  expect(next.volumes(USUAL)).toEqual({ all: 10, sfx: 20, radio: 30 });
  expect(next.station(6)).toBe(4);
});

test('damaged volumes fall back to the usual ones', () => {
  expect(new SoundMemory(createStore({ 'sangal.laut': '{' })).volumes(USUAL)).toEqual(USUAL);
});
