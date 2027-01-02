// SANGAL ONE · Connects the settings (src/ui/settings) with the former scripts
import { parts } from '../parts.js';
import { SettingsMenu } from '../../ui/settings/settings-menu';
import { content } from '../core/loaded-data.js';

export let settings, showSettings;
export function setup() {
  const host = {
    ...parts.menuHost.menuHost,
    isBlocked: () => parts.guide.archive.open || parts.info.info.open || parts.start.starting,
    levels: Object.entries(parts.levels.LEVELS).map(([id, { name }]) => ({ id, name })),
    currentLevel: parts.levels.LEVEL,
    chooseLevel: parts.levels.chooseLevel,
    volumes: parts.sound.volume,
    setVolume: parts.sound.setVolume,
    isSoundOn: () => parts.sound.soundOn,
    setSound: parts.sound.setSound,
    showStart: () => parts.start.showStart(),
  };
  const menu = new SettingsMenu(content.menus, host, parts.menuHost.hasKeyboard());
  settings = menu.window.dialog;
  showSettings = () => menu.window.toggle();
}
