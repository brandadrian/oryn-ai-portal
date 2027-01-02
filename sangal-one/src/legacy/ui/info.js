// SANGAL ONE · Connects the window with controls and credits (src/ui/info) with the former scripts
import { createInfoWindow } from '../../ui/info/info-window';
import { content } from '../core/loaded-data.js';
import { archive } from './guide.js';
import { hasKeyboard, menuHost } from './menu-host.js';
import { settings } from './settings.js';
import { starting } from './start.js';

export let info, infoTrigger, showInfo;
export function setup() {
  const { menus: labels, controls, credits } = content;
  const sections = hasKeyboard() ? controls.keyboard : controls.touch;
  const host = { ...menuHost, isBlocked: () => archive.open || settings.open || starting };
  const menu = createInfoWindow({ labels, sections, credits: credits.full }, host, hasKeyboard() ? 'I' : '');
  info = menu.dialog;
  infoTrigger = menu.trigger;
  showInfo = () => menu.toggle();
}
