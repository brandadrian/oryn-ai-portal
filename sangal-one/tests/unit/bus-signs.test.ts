import { expect, test } from 'vitest';
import { paintBusSigns } from '../../src/world/vehicles/bus-signs';

/** A drawing surface that writes down what is done with it */
function recorder(): { context: CanvasRenderingContext2D; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const state: Record<string, unknown> = {};
  const context = new Proxy(
    {},
    {
      get: (_target, name: string) => {
        if (name === 'measureText') return (text: string) => ({ width: text.length * 7.5 });
        if (name in state) return state[name];
        return (...args: unknown[]) => calls.push([name, ...args]);
      },
      set: (_target, name: string, value) => {
        state[name] = value;
        calls.push(['set', name, value]);
        return true;
      },
    },
  ) as CanvasRenderingContext2D;
  return { context, calls };
}

const hashOf = (values: unknown): number => {
  const text = JSON.stringify(values);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619) >>> 0;
  return hash;
};

test('the signs of all kinds of buses are painted as before', () => {
  const all: unknown[] = [];
  for (const kind of ['post', 'bus', 'gelenk', 'doppel'])
    for (const line of [null, { ref: '7', destination: 'Winkeln' }])
      for (const plate of [1, 6, 15]) {
        const { context, calls } = recorder();
        paintBusSigns(context, {
          kind,
          line,
          number: '131',
          plate,
          plateCount: 16,
          plates: { id: 'plates' } as unknown as CanvasImageSource,
        });
        all.push(calls);
      }
  expect(all).toHaveLength(24);
  expect(hashOf(all)).toBe(4178403300);
});

test('a post bus shows no company name of the city and a service trip says so', () => {
  const { context, calls } = recorder();
  paintBusSigns(context, {
    kind: 'post',
    line: null,
    number: '0',
    plate: 0,
    plateCount: 16,
    plates: {} as CanvasImageSource,
  });
  const written = calls.filter((call) => call[0] === 'fillText').map((call) => call[1]);
  expect(written).toContain('PostAuto');
  expect(written).not.toContain('VBSG');
  expect(written).not.toContain('st.galler');
});
