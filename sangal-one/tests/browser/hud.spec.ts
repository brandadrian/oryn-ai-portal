import { expect, type Page } from '@playwright/test';
import { test } from './game-page';

/** What lies over the picture and must not cover each other, see FR-105 part B */
const PARTS = [
  'header',
  '#msg',
  '#map',
  '#loc',
  '#help',
  '#mission',
  '#say',
  '#guideTrigger',
  '#soundTrigger',
  '#settingsTrigger',
  '#infoTrigger',
  '#moreTrigger',
  '#tc .stick',
  '#tc .bE',
  '#tc .bS',
  '#tc .bP',
  '#tc .bN',
  '#tc .bF',
];
const BUTTONS = ['#moreTrigger', '#more button', '#tc .btns button'];

const faults = (page: Page): Promise<string[]> =>
  page.evaluate((parts) => {
    const boxes = parts.flatMap((name) => {
      const box = document.querySelector(name)?.getBoundingClientRect();
      return box?.width ? [{ name, box }] : [];
    });
    const cut = boxes
      .filter(({ box }) => box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight)
      .map(({ name }) => `${name} is cut off`);
    const covered = boxes.flatMap(({ name, box }, i) =>
      boxes
        .slice(i + 1)
        .filter(
          ({ box: other }) =>
            box.right > other.left &&
            box.left < other.right &&
            box.bottom > other.top &&
            box.top < other.bottom,
        )
        .map((other) => `${name} and ${other.name} overlap`),
    );
    return [...cut, ...covered];
  }, PARTS);

const smallButtons = (page: Page): Promise<string[]> =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll<HTMLElement>(selector)]
        .filter((button) => {
          const { width, height } = button.getBoundingClientRect();
          const size = parseFloat(getComputedStyle(button).fontSize);
          return width > 0 && (width < 44 || height < 44 || size < 14);
        })
        .map((button) => button.id || button.className),
    BUTTONS.join(','),
  );

test('map, task, hint and buttons cover nothing and are big enough, upright and across', async ({
  sharedGame: game,
}, { outputDir, project }) => {
  const { page } = game;
  const size = page.viewportSize() ?? { width: 0, height: 0 };
  const isPhone = Boolean(project.use.hasTouch);
  const other = isPhone ? { width: size.height, height: size.width } : { width: 1000, height: size.height };
  // The same boxes that the game shows, held still with a long sentence
  const show = (isShown: boolean): Promise<void> =>
    page.evaluate((isOn) => {
      const mission = document.getElementById('mission');
      const say = document.getElementById('say');
      if (!mission || !say) throw new Error('no box for the task or the hint');
      // Without a mission the game hides the box in every picture, so it must not reach it meanwhile
      Reflect.deleteProperty(mission, 'hidden');
      mission.hidden = !isOn;
      if (isOn) Object.defineProperty(mission, 'hidden', { configurable: true, set: () => undefined });
      say.classList.toggle('on', isOn);
      const text = mission.querySelector('.text');
      if (text) text.textContent = 'Geh zum Training im Espenmoos und triff Tranquillo';
      say.textContent = 'Der Zug fährt gerade. An der Haltestelle einsteigen.';
    }, isShown);
  for (const [index, viewport] of [size, other].entries()) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${outputDir}/../hud-${project.name}-${index}.png` });
    await show(true);
    await page.screenshot({ path: `${outputDir}/../hud-${project.name}-${index}-task.png` });
    expect(await faults(page)).toEqual([]);
    if (isPhone) expect(await smallButtons(page), 'too small for a finger').toEqual([]);
    await show(false);
  }
  await page.setViewportSize(size);
  game.expectNoErrors();
});
