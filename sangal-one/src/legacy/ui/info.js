// SANGAL ONE · Connects the window with controls and credits (src/ui/info) with the former scripts
import { parts } from '../parts.js';
import { createInfoWindow } from '../../ui/info/info-window';
import { content } from '../core/loaded-data.js';

export let info, infoTrigger, showInfo;
export function setup() {
  const { menus: labels, controls, credits } = content;
  const sections = parts.menuHost.hasKeyboard() ? controls.keyboard : controls.touch;
  const host = {
    ...parts.menuHost.menuHost,
    isBlocked: () => parts.guide.archive.open || parts.settings.settings.open || parts.start.starting,
  };
  const menu = createInfoWindow(
    { labels, sections, credits: credits.full },
    host,
    parts.menuHost.hasKeyboard() ? 'I' : '',
  );
  info = menu.dialog;
  infoTrigger = menu.trigger;
  showInfo = () => menu.toggle();
}
