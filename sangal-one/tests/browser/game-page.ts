import { expect, test as base, type Page } from '@playwright/test';

export interface Position {
  x: number;
  z: number;
}

const START_TIMEOUT_MS = 60_000;
const JUMP_TIMEOUT_MS = 20_000;

/** The running game in a browser page, with the errors it reported. */
export class GamePage {
  readonly page: Page;
  #errors: string[] = [];

  constructor(page: Page) {
    this.page = page;
    page.on('pageerror', (error) => this.#errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') this.#errors.push(message.text());
    });
    page.on('response', (response) => {
      if (response.status() >= 400) this.#errors.push(`${response.status()} ${response.url()}`);
    });
  }

  async open(path = ''): Promise<void> {
    await this.page.goto(path);
    await this.waitUntilRunning();
  }

  async waitUntilRunning(): Promise<void> {
    await this.page.waitForFunction(() => window.lastUI > 0, null, { timeout: START_TIMEOUT_MS });
  }

  /** Leaves the start screen the way a player does. */
  async begin(): Promise<void> {
    await this.page.click('#go:not([disabled])', { timeout: START_TIMEOUT_MS });
    await this.page.waitForFunction(() => !window.starting);
  }

  async jumpTo({ x, z }: Position): Promise<void> {
    await this.page.evaluate(
      ([targetX, targetZ, timeout]) =>
        new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => {
            reject(new Error(`The jump did not arrive within ${timeout / 1000} s`));
          }, timeout);
          window.jumpTo(targetX, targetZ, () => {
            clearTimeout(timer);
            resolve();
          });
        }),
      [x, z, JUMP_TIMEOUT_MS] as const,
    );
  }

  /** Presses a button that is in the menu on phones and at the edge of the screen on a PC. */
  async pressMenuButton(selector: string): Promise<void> {
    await this.openTouchMenu();
    await this.page.locator(selector).click();
  }

  /** On a PC there is no such menu. */
  async openTouchMenu(): Promise<void> {
    const trigger = this.page.locator('#moreTrigger');
    if ((await trigger.count()) && (await this.page.locator('#more').isHidden())) await trigger.click();
  }

  position(): Promise<Position> {
    return this.page.evaluate(() => ({ x: window.x, z: window.z }));
  }

  isOnStartScreen(): Promise<boolean> {
    return this.page.evaluate(() => window.starting);
  }

  /** Fails if the game reported an error since the last call. */
  expectNoErrors(): void {
    const errors = [...new Set(this.#errors)];
    this.#errors = [];
    expect(errors, 'errors reported by the game').toEqual([]);
  }
}

/** `game` is a fresh page per test. `sharedGame` stays open for all tests of a file, which saves the start. */
export const test = base.extend<{ game: GamePage }, { sharedGame: GamePage }>({
  game: async ({ page }, use) => {
    const game = new GamePage(page);
    await game.open();
    await use(game);
    game.expectNoErrors();
  },
  sharedGame: [
    async ({ browser }, use, workerInfo) => {
      const context = await browser.newContext(workerInfo.project.use);
      const game = new GamePage(await context.newPage());
      await game.open();
      await game.begin();
      await use(game);
      await context.close();
    },
    { scope: 'worker', timeout: 2 * START_TIMEOUT_MS },
  ],
});
