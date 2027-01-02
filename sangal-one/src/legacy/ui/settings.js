// SANGAL ONE · Connects the settings (src/ui/settings) with the former scripts
import { SettingsMenu } from '../../ui/settings/settings-menu';
import { setSound, setVolume, soundOn, volume } from '../audio/sound.js';
import { content } from '../core/loaded-data.js';
import { LEVEL, LEVELS, chooseLevel } from '../core/quality/levels.js';
import { archive } from './guide.js';
import { info } from './info.js';
import { hasKeyboard, menuHost } from './menu-host.js';
import { showStart, starting } from './start.js';

export let settings, showSettings;
export function setup() {
  const host = {
    ...menuHost,
    isBlocked: () => archive.open || info.open || starting,
    levels: Object.entries(LEVELS).map(([id, { name }]) => ({ id, name })),
    currentLevel: LEVEL,
    chooseLevel,
    volumes: volume,
    setVolume,
    isSoundOn: () => soundOn,
    setSound,
    showStart: () => showStart(),
  };
  const menu = new SettingsMenu(content.menus, host, hasKeyboard());
  settings = menu.window.dialog;
  showSettings = () => menu.window.toggle();
}
