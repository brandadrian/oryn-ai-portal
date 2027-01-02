// Which windows cover the game. No part of its own: every part may import it, the windows are looked up when asked
import { parts } from './parts';

const isOpen = (dialog: unknown): boolean => (dialog as HTMLDialogElement).open;

export const isStartOpen = (): boolean => parts.start.starting;
export const isGuideOpen = (): boolean => isOpen(parts.guide.archive);
export const isInfoOpen = (): boolean => isOpen(parts.info.info);
export const isSettingsOpen = (): boolean => isOpen(parts.settings.settings);
export const isMapOpen = (): boolean => parts.menuHost.isMapOpen();

/** One of the windows that leave the city running: the large map, the known places or the controls. */
export const isReading = (): boolean => isMapOpen() || isGuideOpen() || isInfoOpen();
export const isAnyWindowOpen = (): boolean => isStartOpen() || isSettingsOpen() || isReading();
