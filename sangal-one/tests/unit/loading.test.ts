import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoadingGate, type GateParts } from '../../src/app/loading/loading-gate';
import { Progress } from '../../src/domain/loading/progress';
import { buildTiles, type TileWorld } from '../../src/domain/loading/surroundings';

/** Tiles that are built when the test says so */
function createWorld(keys: string[]) {
  const built = new Set<string>();
  const waiting = new Map<string, (() => void)[]>();
  const world: TileWorld = {
    keysAround: (_place, reach) => (reach === 0 ? ['ground'] : keys),
    isBuilt: (key) => built.has(key),
    load: (key) =>
      new Promise<void>((resolve) => {
        if (built.has(key)) resolve();
        else waiting.set(key, [...(waiting.get(key) ?? []), resolve]);
      }),
  };
  const finish = async (key: string, isGood = true) => {
    if (isGood) built.add(key);
    waiting.get(key)?.forEach((resolve) => {
      resolve();
    });
    waiting.delete(key);
    await vi.advanceTimersByTimeAsync(0);
  };
  return { world, finish };
}

function createGate(keys: string[]) {
  const { world, finish } = createWorld(keys);
  let isOpen = false;
  let offered: { label: string; press: () => void }[] = [];
  const screen = {
    get isOpen() {
      return isOpen;
    },
    show: vi.fn(() => {
      isOpen = true;
      offered = [];
    }),
    hide: vi.fn(() => {
      isOpen = false;
    }),
    progress: vi.fn(),
    offer: vi.fn((choices: typeof offered) => {
      offered = choices;
    }),
  };
  const parts: GateParts = {
    screen,
    world,
    random: () => 0,
    content: {
      labels: { failed: 'failed', retry: 'retry', back: 'back', anyway: 'anyway' },
      loading: { sayings: ['Hoi'], pictures: { Olma: 'olma.webp' } },
    },
  };
  const press = (label: string) => offered.find((choice) => choice.label === label)?.press();
  const labels = () => offered.map(({ label }) => label);
  return { gate: new LoadingGate(parts), screen, finish, press, labels };
}

const START = { place: { x: 0, z: 0 }, name: 'Olma', back: vi.fn() };

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('progress', () => {
  it('never goes back', () => {
    const progress = new Progress();
    expect(progress.update(2, 4)).toBe(0.5);
    expect(progress.update(1, 4)).toBe(0.5);
    expect(progress.update(0, 0)).toBe(1);
  });
});

describe('building tiles', () => {
  it('tells how many are built and whether all of them are', async () => {
    const { world, finish } = createWorld(['a', 'b']);
    const seen: number[] = [];
    const result = buildTiles(world, ['a', 'b'], (built) => seen.push(built));
    await finish('a');
    await finish('b', false);
    expect(await result).toBe(false);
    expect(seen).toEqual([0, 1, 1]);
  });
});

describe('loading gate', () => {
  it('does not show at all if everything is built', async () => {
    const { gate, screen, finish } = createGate(['a']);
    await finish('a');
    await gate.coverStart(START);
    expect(screen.show).not.toHaveBeenCalled();
  });

  it('shows picture and progress, and opens when the last tile is built', async () => {
    const { gate, screen, finish } = createGate(['a', 'b']);
    void gate.coverStart(START);
    expect(screen.show).toHaveBeenCalledWith('Hoi', { name: 'Olma', picture: 'olma.webp' });
    await finish('a');
    expect(screen.progress).toHaveBeenLastCalledWith(0.5);
    expect(gate.isCovering).toBe(true);
    await finish('b');
    expect(gate.isCovering).toBe(false);
  });

  it('offers to go in after ten seconds', async () => {
    const { gate, press, labels, finish } = createGate(['a']);
    void gate.coverStart({ ...START, name: undefined });
    await vi.advanceTimersByTimeAsync(9000);
    expect(labels()).toEqual([]);
    await vi.advanceTimersByTimeAsync(2000);
    expect(labels()).toEqual([]);
    await finish('ground');
    await vi.advanceTimersByTimeAsync(200);
    expect(labels()).toEqual(['anyway']);
    press('anyway');
    expect(gate.isCovering).toBe(false);
  });

  it('offers to try again or to go back after a failure', async () => {
    const { gate, press, labels, finish } = createGate(['a']);
    const back = vi.fn();
    void gate.coverStart({ ...START, back });
    await finish('a', false);
    expect(labels()).toEqual(['retry', 'back']);
    press('back');
    expect(back).toHaveBeenCalledOnce();
    expect(gate.isCovering).toBe(false);
  });

  it('shows a jump only if it takes longer than half a second', async () => {
    const { gate, screen } = createGate(['a']);
    gate.jumpBegins({ target: START.place, reach: 100 });
    await vi.advanceTimersByTimeAsync(400);
    gate.open();
    await vi.advanceTimersByTimeAsync(400);
    expect(screen.show).not.toHaveBeenCalled();
    gate.jumpBegins({ target: START.place, reach: 100 });
    await vi.advanceTimersByTimeAsync(600);
    expect(screen.show).toHaveBeenCalledWith('Hoi', undefined);
  });
});
