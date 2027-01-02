// What every window above the game needs
import { pageCanvas } from '../../../ui/page-elements';
import type { MenuHost } from '../../../ui/menu/menu-window';
import { game } from '../core/state';
import { parts } from '../parts';

export type WindowName = 'guide' | 'info' | 'settings' | 'start';

const isOpen: Readonly<Record<WindowName, () => boolean>> = {
  guide: () => parts.guide.archive.open,
  info: () => parts.info.info.open,
  settings: () => parts.settings.settings.open,
  start: () => parts.start.starting,
};
const WINDOWS: readonly WindowName[] = ['guide', 'info', 'settings', 'start'];

/** Is any window open, apart from this one? */
export const isWindowOpen = (except?: WindowName): boolean =>
  WINDOWS.some((name) => name !== except && isOpen[name]());

export const hasKeyboard = (): boolean => !document.documentElement.classList.contains('touch');
export const largeMap = (): HTMLCanvasElement => pageCanvas('big');
export const isMapOpen = (): boolean => !largeMap().hidden;

export const menuHost: Pick<MenuHost, 'coverGame' | 'releaseKeys'> = {
  coverGame: () => {
    largeMap().hidden = true;
    game.keys = {};
  },
  releaseKeys: () => {
    game.keys = {};
  },
};
