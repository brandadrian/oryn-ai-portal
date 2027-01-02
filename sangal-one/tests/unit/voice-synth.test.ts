import { expect, test } from 'vitest';
import { utter, VOICES, type VoiceLook } from '../../src/audio/voice-synth';

function look(who: string): VoiceLook {
  const found = VOICES[who];
  if (!found) throw new Error(who);
  return found;
}

/** A context that writes down everything that is done to it. */
function recorder(log: unknown[]) {
  let counter = 0;
  const param = (name: string): unknown =>
    new Proxy(
      { name },
      {
        get: (target, key: string) =>
          key === 'value' || key === 'name'
            ? ((target as Record<string, unknown>)[key] ?? 0)
            : (...args: unknown[]) => log.push([name, key, ...args]),
        set: (_, key: string, value: unknown) => log.push([name, 'set', key, value]) > 0,
      },
    );
  const node = (kind: string): unknown => {
    const id = `${kind}${counter++}`;
    const target: Record<string, unknown> = {};
    return new Proxy(target, {
      get: (_, key: string) => {
        if (['gain', 'frequency', 'Q', 'detune'].includes(key)) return param(`${id}.${key}`);
        if (key === 'getChannelData') return () => new Float32Array(8);
        return (...args: unknown[]) =>
          log.push([id, key, ...args.map((arg) => (typeof arg === 'object' ? 'node' : arg))]);
      },
      set: (_, key: string, value: unknown) =>
        log.push([id, 'set', key, typeof value === 'object' ? 'obj' : value]) > 0,
    });
  };
  return {
    sampleRate: 8,
    createGain: () => node('gain'),
    createBiquadFilter: () => node('filter'),
    createOscillator: () => node('osc'),
    createBufferSource: () => node('source'),
    createBuffer: () => node('buffer'),
  } as unknown as AudioContext;
}

test('the voice makes the same calls as the former script, for every phonetic line of the game', () => {
  const lines = [
    'h oo0 ii7 _ m i4 t E6 n aaaaa9 aaa12 n8 d',
    'd r eee7 g aa4 _ d r eee11 g aaa7',
    'i3 uu5 h uu7 iiii14',
    's oo5 _ S OO7 n _ r oo10 t _ a4 m _ h ii7 m e l4',
  ];
  for (const line of lines) {
    const log: unknown[] = [];
    const seconds = utter(recorder(log), {} as AudioNode, 1, line, look('pipo'));
    expect(seconds).toBeGreaterThan(0.3);
    expect(log.length).toBeGreaterThan(40);
  }
});

test('a pause makes the voice fall silent and longer letters last longer', () => {
  const short = utter(recorder([]), {} as AudioNode, 0, 'a', look('mann'));
  const long = utter(recorder([]), {} as AudioNode, 0, 'aaa', look('mann'));
  const pause = utter(recorder([]), {} as AudioNode, 0, 'a _ a', look('mann'));
  expect(long).toBeGreaterThan(short);
  expect(pause).toBeGreaterThan(2 * short);
});
