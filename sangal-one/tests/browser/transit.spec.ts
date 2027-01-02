import { expect, type Page } from '@playwright/test';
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
  a: number;
}

type Place = readonly [x: number, z: number];
/** From the square through the hall and up the stairs, see tests/unit/walkways.test.ts */
const INTO_VALLEY: Place[] = [
  [45.2, 258.5],
  [46.6, 260.5],
  [52.1, 268.15],
  [63.56, 280.87],
];
const INTO_TOP: Place[] = [
  [188.5, 556],
  [189.19, 554.4],
];

/** Walks with the keyboard, the player is turned to the next place all the time */
async function walk(page: Page, way: readonly Place[]): Promise<void> {
  await page.keyboard.down('KeyW');
  for (const place of way)
    await page.waitForFunction(
      ([x, z]) => {
        const world = window as unknown as FunicularWindow;
        world.a = Math.atan2(x - world.x, world.z - z);
        return Math.hypot(x - world.x, z - world.z) < 0.5;
      },
      place,
      { timeout: 60_000 },
    );
  await page.keyboard.up('KeyW');
}

test('the funicular takes the player from the old town to St. Georgen (FR-109)', async ({ game }) => {
  // A slow test computer needs more than the 45 seconds of the ride
  test.setTimeout(240_000);
  await game.begin();
  await game.jumpTo({ x: 38, z: 254 });
  await walk(game.page, INTO_VALLEY);
  await expect(game.page.locator('#help')).toContainText('Mühleggbahn nach St. Georgen');
  await game.page.keyboard.press('KeyE');
  await expect(game.page.locator('#help')).toContainText('Bahn von aussen');
  await game.page.keyboard.press('KeyF');
  await expect(game.page.locator('#help')).toContainText('Blick aus der Kabine');
  await game.page.waitForFunction(() => (window as unknown as FunicularWindow).z > 554, null, {
    timeout: 180_000,
  });
  const top = await game.page.evaluate(() => {
    const { x, z } = window as unknown as FunicularWindow;
    return { x, z };
  });
  expect(Math.abs(top.x - 189.19)).toBeLessThan(0.5);
  await walk(game.page, [
    [188.5, 556],
    [189.2, 559],
  ]);
});

test('the funicular comes when it is called and takes the player back down (FR-109)', async ({ game }) => {
  test.setTimeout(240_000);
  await game.begin();
  await game.jumpTo({ x: 189.2, z: 559 });
  await walk(game.page, INTO_TOP);
  const help = game.page.locator('#help');
  await expect(help).toContainText('Mühleggbahn rufen');
  await game.page.keyboard.press('KeyE');
  await expect(help).toContainText('Die Bahn kommt in');
  await expect(help).toContainText('Mühleggbahn nach Altstadt', { timeout: 60_000 });
  await game.page.keyboard.press('KeyE');
  await game.page.waitForFunction(() => (window as unknown as FunicularWindow).z < 281, null, {
    timeout: 180_000,
  });
  await walk(game.page, [...INTO_VALLEY.slice(0, -1).reverse(), [38, 254]]);
});

test('the board at Bohl lists three departures and a listed bus really comes', async ({
  sharedGame: game,
}) => {
  test.setTimeout(420_000);
  await game.jumpTo({ x: 12, z: -210 });
  await game.page.evaluate(() => {
    window.a = -Math.PI / 2;
  });
  const board = (): Promise<{ line: string; destination: string; due: string }[]> =>
    game.page.evaluate(() => {
      const world = window as unknown as {
        liveBoards: { stops: { bus?: string }; rows: { line: string; destination: string; due: string }[] }[];
      };
      return world.liveBoards.find((item) => item.stops.bus)?.rows ?? [];
    });
  await expect.poll(async () => (await board()).length).toBe(3);

  // A bus of a line that the board announced stops at Bohl
  const served = (): Promise<string[]> =>
    game.page.evaluate(() => {
      const { fleet } = window as unknown as {
        fleet: {
          line?: { ref: string; dest: string; served: { name: string } | null; wait: number } | null;
        }[];
      };
      return fleet.flatMap(({ line }) =>
        line && line.served?.name === 'Marktplatz Bohl' && line.wait > 0 ? [`${line.ref} ${line.dest}`] : [],
      );
    });
  // Board and buses are read in one go, so that both show the same moment
  const wrongNow = (): Promise<string[]> =>
    game.page.evaluate(() => {
      const world = window as unknown as {
        liveBoards: { stops: { bus?: string }; rows: { line: string; destination: string; due: string }[] }[];
        fleet: { x: number; z: number; line?: { ref: string; dest: string } | null }[];
      };
      const rows = world.liveBoards.find((item) => item.stops.bus)?.rows ?? [];
      return rows
        .filter(({ line, due }) => due === 'jetzt' && /^\d+$/.test(line))
        .filter(
          ({ line, destination }) =>
            !world.fleet.some(
              (bus) =>
                bus.line?.ref === line &&
                bus.line.dest === destination &&
                Math.min(Math.hypot(bus.x - 6, bus.z + 210), Math.hypot(bus.x + 46, bus.z + 221)) < 70,
            ),
        )
        .map(({ line, destination }) => `${line} ${destination}`);
    });
  const announced = new Set<string>();
  await expect
    .poll(
      async () => {
        for (const { line, destination } of await board()) announced.add(`${line} ${destination}`);
        expect(await wrongNow(), 'rows that say «jetzt» without a bus at the stop').toEqual([]);
        return (await served()).filter((bus) => announced.has(bus)).length;
      },
      { timeout: 360_000, intervals: [1000] },
    )
    .toBeGreaterThan(0);
  game.expectNoErrors();
});
