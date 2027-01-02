// SANGAL ONE · Connects the list of known places (src/ui/guide) with the former scripts
import { viewTowards } from '../../domain/controls/looking';
import { GuideWindow } from '../../ui/guide/guide-window';
import { content } from '../core/loaded-data.js';
import { hypot } from '../core/renderer.js';
import { game } from '../core/state.js';
import { info } from './info.js';
import { hasKeyboard, menuHost } from './menu-host.js';
import { settings } from './settings.js';
import { starting } from './start.js';
import { jumpTo } from './travel.js';

export let archive, trigger, guide, guideWindow;

// The known place is in the middle of the picture afterwards
function goTo({ x, z, lookX, lookZ }) {
  Object.assign(game, { exploring: true, drive: false, v: 0, keys: {} });
  jumpTo(x, z, () => {
    const target = { x: lookX, z: lookZ };
    if (hypot(lookX - game.x, lookZ - game.z) > 1.5) game.a = viewTowards(game, target);
    game.pitch = 0.108;
    game.lastUI = -999;
  });
}

export function setup() {
  const isBlocked = () => info.open || settings.open || starting;
  const host = { ...menuHost, isBlocked, goTo, hasKeyboard: hasKeyboard() };
  guideWindow = new GuideWindow(content.menus, content.hotspots, host);
  archive = guideWindow.window.dialog;
  trigger = guideWindow.window.trigger;
  guide = () => guideWindow.window.toggle();
}
