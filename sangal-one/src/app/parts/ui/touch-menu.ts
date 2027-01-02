// Gathers the buttons for known places, sound, settings, controls and radio in one menu on phones
import { createTouchMenu } from '../../../ui/touch/touch-menu';
import { content } from '../core/loaded-data';
import { parts } from '../parts';

function findButton(selector: string): HTMLButtonElement {
  const found = document.querySelector<HTMLButtonElement>(selector);
  if (!found) throw new Error(`The page has no button ${selector} for the menu`);
  return found;
}

/** Set up after everything that brings one of the buttons */
export function setup(): void {
  if (parts.menuHost.hasKeyboard()) return;
  const { touch, settings, info } = content.menus;
  createTouchMenu(touch.menu, [
    { button: findButton('#guideTrigger') },
    { button: findButton('#soundTrigger'), staysOpen: true },
    { button: findButton('.bT'), staysOpen: true },
    { button: findButton('#settingsTrigger'), name: settings.title },
    { button: findButton('#infoTrigger'), name: info.title },
  ]);
}
