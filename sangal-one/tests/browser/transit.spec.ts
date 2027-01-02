import { expect } from '@playwright/test';
import { test } from './game-page';

const MARKTPLATZ = { x: -21, z: -214 };

/** What the former scripts of the railway and the buses put on window in the test build. */
interface TransitWindow {
  railway: {
    PERIOD: number;
    START: [number, number];
    PLAN: { halts: { s: number; h: { name: string } }[]; arrive: Float32Array; leave: Float32Array }[];
    runs: Map<
      string,
      { halt: { stop: { name: string } } | null; v: number; model: { lead: unknown } | null }
    >;
    clock: number;
  };
  busLines: { ref: string; dest: string; stops: { name: string }[] }[];
  boardBus: (vehicle: unknown) => void;
  askOff: () => void;
  rideAlong: (seconds: number) => void;
  passenger: unknown;
  drive: boolean;
}

test('the timetable and the bus lines come from the content of the year', async ({ sharedGame: game }) => {
  const facts = await game.page.evaluate(() => {
    const world = window as unknown as TransitWindow;
    return {
      period: world.railway.PERIOD,
      halts: world.railway.PLAN.map((plan) => plan.halts.map((halt) => halt.h.name)),
      lines: world.busLines.length,
      first: world.busLines[0]?.ref,
      stops: world.busLines[0]?.stops.length,
    };
  });
  expect(facts.period).toBeCloseTo(404.53, 1);
  expect(facts.halts[0]?.[0]).toBe('Lustmühle');
  expect(facts.halts[1]?.[0]).toBe('Notkersegg');
  expect(facts.lines).toBe(38);
  expect(facts.first).toBe('1');
  expect(facts.stops).toBeGreaterThan(20);
  game.expectNoErrors();
});

test('a train stands at Marktplatz and the player rides it and steps out', async ({ sharedGame: game }) => {
  await game.jumpTo(MARKTPLATZ);
  // Set the clock to the middle of the wait of the first train of the first direction
  await game.page.evaluate(() => {
    const world = window as unknown as TransitWindow;
    const plan = world.railway.PLAN[0];
    const halt = plan?.halts.find((item) => item.h.name === 'Marktplatz');
    if (!plan || !halt) throw new Error('no halt at Marktplatz');
    const middle = ((plan.arrive[halt.s] ?? 0) + (plan.leave[halt.s] ?? 0)) / 2;
    world.railway.clock = world.railway.START[0] + middle;
  });
  await game.page.waitForFunction(
    () => {
      const run = (window as unknown as TransitWindow).railway.runs.get('0|0');
      return run?.halt?.stop.name === 'Marktplatz' && run.model !== null;
    },
    null,
    { timeout: 20_000 },
  );
  const boarded = await game.page.evaluate(() => {
    const world = window as unknown as TransitWindow;
    const run = world.railway.runs.get('0|0');
    world.boardBus(run?.model?.lead);
    return { passenger: world.passenger !== null, drive: world.drive };
  });
  expect(boarded).toEqual({ passenger: true, drive: true });
  await game.page.evaluate(() => {
    (window as unknown as TransitWindow).askOff();
  });
  await expect
    .poll(() => game.page.evaluate(() => (window as unknown as TransitWindow).passenger), { timeout: 10_000 })
    .toBeNull();
  expect(await game.page.evaluate(() => (window as unknown as TransitWindow).drive)).toBe(false);
  game.expectNoErrors();
});
