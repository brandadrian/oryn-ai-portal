import { expect } from '@playwright/test';
import { test } from './game-page';

const MARKTPLATZ = { x: -21, z: -214 };

/** What the railway and the buses put on window in the test build. */
interface TransitWindow {
  railway: {
    schedule: {
      period: number;
      start: [number, number];
      plans: { halts: { at: number; stop: { name: string } }[]; arrive: Float32Array; leave: Float32Array }[];
    };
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
      period: world.railway.schedule.period,
      halts: world.railway.schedule.plans.map((plan) => plan.halts.map((halt) => halt.stop.name)),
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
    const plan = world.railway.schedule.plans[0];
    const halt = plan?.halts.find((item) => item.stop.name === 'Marktplatz');
    if (!plan || !halt) throw new Error('no halt at Marktplatz');
    const middle = ((plan.arrive[halt.at] ?? 0) + (plan.leave[halt.at] ?? 0)) / 2;
    world.railway.clock = world.railway.schedule.start[0] + middle;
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

interface FunicularWindow {
  x: number;
  z: number;
}

test('the funicular takes the player from the old town to St. Georgen (FR-109)', async ({ game }) => {
  // A slow test computer needs more than the 45 seconds of the ride
  test.setTimeout(240_000);
  await game.begin();
  await game.jumpTo({ x: 38, z: 254 });
  await expect(game.page.locator('#help')).toContainText('Mühleggbahn nach St. Georgen');
  await game.page.keyboard.press('KeyE');
  await expect(game.page.locator('#help')).toContainText('Bahn von aussen');
  await game.page.keyboard.press('KeyF');
  await expect(game.page.locator('#help')).toContainText('Blick aus der Kabine');
  await game.page.waitForFunction(() => (window as unknown as FunicularWindow).z > 557, null, {
    timeout: 180_000,
  });
  const top = await game.page.evaluate(() => {
    const { x, z } = window as unknown as FunicularWindow;
    return { x, z };
  });
  expect(top.x).toBeCloseTo(188.9, 0);
});
