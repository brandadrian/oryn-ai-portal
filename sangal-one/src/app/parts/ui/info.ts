// Connects the window with controls and credits (src/ui/info) with the game
import { createInfoWindow } from '../../../ui/info/info-window';
import type { MenuWindow } from '../../../ui/menu/menu-window';
import { content } from '../core/loaded-data';
import { parts } from '../parts';

let infoWindow: MenuWindow;
/** The dialog of the window */
export let info: HTMLDialogElement;

export function toggleInfo(): void {
  infoWindow.toggle();
}

export function setup(): void {
  const { menus: labels, controls, credits } = content;
  const hasKeyboard = parts.menuHost.hasKeyboard();
  infoWindow = createInfoWindow(
    { labels, sections: hasKeyboard ? controls.keyboard : controls.touch, credits: credits.full },
    { ...parts.menuHost.menuHost, isBlocked: () => parts.menuHost.isWindowOpen('info') },
    hasKeyboard ? 'I' : '',
  );
  info = infoWindow.dialog;
}
