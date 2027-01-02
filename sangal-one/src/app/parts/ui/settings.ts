// Connects the settings (src/ui/settings) with the game
import type { VolumeName } from '../../../content/schemas/menus';
import { SettingsMenu } from '../../../ui/settings/settings-menu';
import { FRAME_LIMITS } from '../../quality/frame-rate';
import { isLevelName } from '../../quality/levels';
import { content } from '../core/loaded-data';
import { parts } from '../parts';

/** The dialog of the window */
export let settings: HTMLDialogElement;

export function setup(): void {
  const { levels, menuHost, start } = parts;
  const sound: { soundOn: boolean; volume: Readonly<Record<VolumeName, number>> } = parts.sound;
  const menu = new SettingsMenu(
    content.menus,
    {
      ...menuHost.menuHost,
      isBlocked: () => menuHost.isWindowOpen('settings'),
      levels: Object.entries(levels.LEVELS).map(([id, { name }]) => ({ id, name })),
      currentLevel: levels.LEVEL,
      chooseLevel: (id) => {
        if (isLevelName(id)) levels.chooseLevel(id);
      },
      frameLimits: FRAME_LIMITS,
      frameLimit: () => parts.loop.frameRate.limit,
      setFrameLimit: (limit) => {
        parts.loop.frameRate.setLimit(limit);
      },
      isRateShown: () => parts.loop.frameRate.isShown,
      setRateShown: (isShown) => {
        parts.loop.frameRate.setShown(isShown);
      },
      volumes: sound.volume,
      setVolume: (name, percent) => {
        parts.sound.setVolume(name, percent);
      },
      isSoundOn: () => sound.soundOn,
      setSound: (isOn) => {
        parts.sound.setSound(isOn);
      },
      showStart: () => {
        start.showStart();
      },
    },
    menuHost.hasKeyboard(),
  );
  settings = menu.window.dialog;
}
