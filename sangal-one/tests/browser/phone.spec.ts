import { expect, type Page } from '@playwright/test';
import phoneContent from '../../src/content/2027/phone.json' with { type: 'json' };
import type { PhoneContent } from '../../src/content/schemas/phone';
import { test } from './game-page';

const phone = phoneContent as PhoneContent;
const QUIET_PLACE = { x: -100, z: -140 };
const ARRIVAL_TIMEOUT_MS = 30_000;

async function openContacts(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.playerPhone.screen.toggle(false);
  });
  await page.locator('#phoneTrigger').click();
  await page.locator('#phone .contacts-app').click();
}

/** Calls somebody and gives the answer with this text. */
async function call(page: Page, name: string, answer: string): Promise<void> {
  await openContacts(page);
  await page.locator('#phone .contacts button', { hasText: name }).click();
  await expect(page.locator('#phone .ringing')).toBeVisible();
  await page.locator('#phone .replies button', { hasText: answer }).click({ timeout: 10_000 });
}

/** Waits until nobody is on the line any more. */
async function endOfCall(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => window.playerPhone.callStep), { timeout: 15_000 }).toBeNull();
}

const visitorCount = (page: Page) => page.evaluate(() => window.playerPhone.visitors.length);

test.beforeEach(async ({ sharedGame: game }) => {
  await endOfCall(game.page);
  await game.jumpTo(QUIET_PLACE);
});

for (const contact of phone.contacts) {
  const invitations = contact.replies.filter((reply) => reply.comes);
  const refusal = contact.replies.find((reply) => !reply.comes);

  for (const [index, { say, visit = contact.visit }] of invitations.entries())
    test(`${contact.name} comes when told «${say}»`, async ({ sharedGame: game }, { outputDir }) => {
      // Whoever is still here from the call before goes first
      await game.page.evaluate((id) => {
        const earlier = window.playerPhone.visitors.find((entry) => entry.contact.id === id);
        earlier?.sendAway();
        for (let i = 0; i < 600 && earlier && earlier.state !== 'gone'; i++) earlier.update(0.25, false);
      }, contact.id);
      await call(game.page, contact.name, say);
      await expect.poll(() => visitorCount(game.page), { timeout: 10_000 }).toBeGreaterThan(0);
      const visitor = () =>
        game.page.evaluate((id) => {
          const found = window.playerPhone.visitors.find((entry) => entry.contact.id === id);
          if (!found) return null;
          return {
            state: found.state,
            distance: Math.hypot(found.place.x - window.x, found.place.z - window.z),
          };
        }, contact.id);
      await expect
        .poll(async () => (await visitor())?.state, { timeout: ARRIVAL_TIMEOUT_MS })
        .toBe('staying');
      expect((await visitor())?.distance).toBeLessThan(visit.stopDistance + 0.2);
      await game.page.evaluate((id) => {
        const found = window.playerPhone.visitors.find((entry) => entry.contact.id === id);
        if (found) window.a = Math.atan2(found.place.x - window.x, window.z - found.place.z);
      }, contact.id);
      await game.page.waitForTimeout(900);
      await game.page.screenshot({ path: `${outputDir}/../visitor-${contact.id}-${index}.png` });
      game.expectNoErrors();
    });

  test(`${contact.name} stays away otherwise`, async ({ sharedGame: game }) => {
    const before = await visitorCount(game.page);
    await openContacts(game.page);
    await game.page.locator('#phone .contacts button', { hasText: contact.name }).click();
    const reply = game.page.locator('#phone .replies button', { hasText: refusal?.say ?? '' });
    const isVisiting = before > 0;
    if (!isVisiting) await reply.click({ timeout: 10_000 });
    await expect(game.page.locator('#phone .caller')).toBeVisible();
    await endOfCall(game.page);
    await expect(game.page.locator('#phone .contacts')).toBeVisible();
    expect(await visitorCount(game.page)).toBeLessThanOrEqual(before);
    game.expectNoErrors();
  });
}

/** Names of the controls and texts under this part of the phone. */
function coveredBy(page: Page, selector: string): Promise<string[]> {
  return page.evaluate((part) => {
    const box = (node: Element) => node.getBoundingClientRect();
    const phonePart = box(document.querySelector(part) ?? document.body);
    return [...document.querySelectorAll('button, .stick, header, aside, footer, #help, #map')]
      .filter((node) => node.id !== 'phoneTrigger' && !node.closest('#phone') && box(node).width > 0)
      .filter((node) => {
        const other = box(node);
        return (
          other.right > phonePart.left &&
          other.left < phonePart.right &&
          other.bottom > phonePart.top &&
          other.top < phonePart.bottom
        );
      })
      .map((node) => node.id || node.className || node.tagName);
  }, selector);
}

test('the phone looks out at the bottom right and covers nothing, in the pocket and in the hand', async ({
  sharedGame: game,
}, { outputDir, project }) => {
  const { page } = game;
  const size = page.viewportSize() ?? { width: 0, height: 0 };
  const isPhone = Boolean(project.use.hasTouch);
  // A phone is also held upright, a PC window is also narrow
  const other = isPhone ? { width: size.height, height: size.width } : { width: 1000, height: size.height };
  await page.evaluate(() => {
    window.playerPhone.screen.toggle(false);
  });
  for (const [index, viewport] of [size, other].entries()) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${outputDir}/../phone-pocket-${index}.png` });
    const pocket = await page.locator('#phoneTrigger').boundingBox();
    if (!pocket) throw new Error('no phone in the pocket');
    const visible = isPhone ? viewport.width - pocket.x : viewport.height - pocket.y;
    expect(visible).toBeGreaterThanOrEqual(44);
    expect(pocket.x + pocket.width / 2).toBeGreaterThan(viewport.width / 2);
    // On a phone the joystick has the corner, the phone sits just above it. On a PC it is in the corner itself.
    const stick = isPhone ? await page.locator('.stick').boundingBox() : null;
    const gap = (stick?.y ?? viewport.height) - (pocket.y + pocket.height);
    expect(gap).toBeLessThan(isPhone ? 40 : 0);
    if (isPhone) expect(gap).toBeGreaterThanOrEqual(0);
    expect(await coveredBy(page, '#phoneTrigger'), 'covered by the pocket').toEqual([]);

    await page.locator('#phoneTrigger').click();
    await expect(page.locator('#phone .apps')).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${outputDir}/../phone-open-${index}.png` });
    await expect(page.locator('#phoneTrigger')).not.toBeInViewport();
    expect(await coveredBy(page, '#phone'), 'covered by the open phone').toEqual([]);
    await page.locator('#phone .navigation button').last().click();
    await expect(page.locator('#phoneTrigger')).toBeInViewport();
  }
  await page.setViewportSize(size);
  game.expectNoErrors();
});

test('arrow up, C, arrows, Enter and Backspace work the phone', async ({ sharedGame: game }, { project }) => {
  test.skip(Boolean(project.use.hasTouch), 'phones have no keys');
  await game.page.evaluate(() => {
    window.playerPhone.screen.toggle(false);
  });
  const { keyboard } = game.page;
  const isOpen = () => game.page.evaluate(() => window.playerPhone.screen.isOpen);
  const start = await game.position();
  await keyboard.press('ArrowUp');
  expect(await isOpen()).toBe(true);
  await keyboard.press('Enter');
  await keyboard.press('ArrowDown');
  await keyboard.press('ArrowDown');
  await expect(game.page.locator('#phone .contacts .selected')).toContainText('Beat Breu');
  await keyboard.press('Backspace');
  await expect(game.page.locator('#phone .apps')).toBeVisible();
  await keyboard.press('Backspace');
  expect(await isOpen()).toBe(false);
  await keyboard.press('KeyC');
  expect(await isOpen()).toBe(true);
  await keyboard.press('KeyC');
  expect(await isOpen()).toBe(false);
  expect(await game.position(), 'the arrow keys do not move the player').toEqual(start);
});

test('only W A S D move the player, also while the phone is out', async ({ sharedGame: game }, {
  project,
}) => {
  test.skip(Boolean(project.use.hasTouch), 'phones have no keys');
  const { keyboard } = game.page;
  await game.page.evaluate(() => {
    window.playerPhone.screen.toggle(false);
  });
  const start = await game.position();
  await keyboard.down('ArrowDown');
  await game.page.waitForTimeout(600);
  await keyboard.up('ArrowDown');
  expect(await game.position()).toEqual(start);
  await keyboard.press('KeyC');
  await keyboard.down('KeyW');
  await expect.poll(() => game.position()).not.toEqual(start);
  await keyboard.up('KeyW');
  await keyboard.press('KeyC');
  game.expectNoErrors();
});
