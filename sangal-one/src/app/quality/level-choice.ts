import { session } from '../browser-session';
import type { Spot } from '../session-memory';
import { pickLevel, type LevelName } from './levels';

const LEVEL_KEY = 'qualitaet';
const SPOT_KEY = 'ort';

/** Without storage, as in some private windows, the game only forgets the choice. */
function tryStorage<Result>(access: () => Result): Result | null {
  try {
    return access();
  } catch {
    return null;
  }
}

export function readLevel(): LevelName {
  const isPhone = document.documentElement.classList.contains('touch');
  const fromLink = /[?&]qualitaet=(\w+)/.exec(window.location.search)?.[1];
  return pickLevel(fromLink ?? tryStorage(() => localStorage.getItem(LEVEL_KEY)), isPhone);
}

/** Loads the page again with another level, at the same place. */
export function changeLevel(name: LevelName, { x, z, angle }: Spot): void {
  tryStorage(() => {
    localStorage.setItem(LEVEL_KEY, name);
    sessionStorage.setItem(SPOT_KEY, [x, z, angle].map((value) => value.toFixed(2)).join(','));
  });
  const url = new URL(window.location.href);
  url.searchParams.delete(LEVEL_KEY);
  url.hash = '';
  window.history.replaceState(null, '', url.href.replace(/#$/, ''));
  window.location.reload();
}

/** Place where the game goes on after a change of the level, or after the browser threw the page away. */
export function takeSavedSpot(): Spot | null {
  const stored = tryStorage(() => {
    const text = sessionStorage.getItem(SPOT_KEY);
    sessionStorage.removeItem(SPOT_KEY);
    return text;
  });
  const interrupted = session.takeInterrupted();
  if (!stored) return interrupted;
  const [x = 0, z = 0, angle = 0] = stored.split(',').map(Number);
  return { x, z, angle };
}
