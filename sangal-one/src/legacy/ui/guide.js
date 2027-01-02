// SANGAL ONE · Connects the list of known places (src/ui/guide) with the former scripts
import { parts } from '../parts.js';
import { viewTowards } from '../../domain/controls/looking';
import { GuideWindow } from '../../ui/guide/guide-window';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

export let archive, trigger, guide, guideWindow;

// The known place is in the middle of the picture afterwards
function goTo({ x, z, lookX, lookZ }) {
  Object.assign(game, { exploring: true, drive: false, v: 0, keys: {} });
  parts.travel.jumpTo(x, z, () => {
    const target = { x: lookX, z: lookZ };
    if (Math.hypot(lookX - game.x, lookZ - game.z) > 1.5) game.a = viewTowards(game, target);
    game.pitch = 0.108;
    game.lastUI = -999;
  });
}

export function setup() {
  const isBlocked = () => parts.info.info.open || parts.settings.settings.open || parts.start.starting;
  const host = { ...parts.menuHost.menuHost, isBlocked, goTo, hasKeyboard: parts.menuHost.hasKeyboard() };
  guideWindow = new GuideWindow(content.menus, content.hotspots, host);
  archive = guideWindow.window.dialog;
  trigger = guideWindow.window.trigger;
  guide = () => guideWindow.window.toggle();
}
