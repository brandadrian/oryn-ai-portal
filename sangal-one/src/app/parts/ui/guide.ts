// Connects the list of known places (src/ui/guide) with the game
import { viewTowards } from '../../../domain/controls/looking';
import type { Spot } from '../../../domain/search/place-search';
import { GuideWindow } from '../../../ui/guide/guide-window';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

export let guideWindow: GuideWindow;
/** The dialog of the window */
export let archive: HTMLDialogElement;

export function toggleGuide(): void {
  guideWindow.window.toggle();
}

/** The known place is in the middle of the picture afterwards. */
function goTo({ x, z, lookX, lookZ }: Spot): void {
  Object.assign(game, { exploring: true, drive: false, v: 0, keys: {} });
  parts.travel.jumpTo(x, z, () => {
    const target = { x: lookX, z: lookZ };
    if (Math.hypot(lookX - game.x, lookZ - game.z) > 1.5) game.a = viewTowards(game, target);
    game.pitch = 0.108;
    game.lastUI = -999;
  });
}

export function setup(): void {
  guideWindow = new GuideWindow(content.menus, content.hotspots, {
    ...parts.menuHost.menuHost,
    isBlocked: () => parts.menuHost.isWindowOpen('guide'),
    goTo,
    hasKeyboard: parts.menuHost.hasKeyboard(),
  });
  archive = guideWindow.window.dialog;
}
