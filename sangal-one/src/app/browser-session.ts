import { START_YEAR } from '../years/start-year';
import { SessionMemory, type Spot } from './session-memory';

const SAVE_INTERVAL_MS = 2000;

/** One memory per browser tab. It survives a reload and a page that the browser throws away. */
export const session = new SessionMemory(window.sessionStorage, START_YEAR);

/**
 * Saves the place every two seconds while somebody plays and once more when the page is left.
 * `currentSpot` returns null where the place is not kept: on the start screen and in a bus or train.
 * If the browser takes the graphics card away, the page loads again and goes on at the same place.
 */
export function keepSession(currentSpot: () => Spot | null, canvas: HTMLCanvasElement): void {
  let isRestarting = false;
  const save = () => {
    const spot = currentSpot();
    if (spot) session.remember(spot);
  };
  window.setInterval(save, SAVE_INTERVAL_MS);
  window.addEventListener('pagehide', () => {
    // Without the graphics card the place was saved already, and the restart counts as an interruption
    if (isRestarting) return;
    save();
    session.leave();
  });
  canvas.addEventListener('webglcontextlost', () => {
    isRestarting = true;
    save();
    window.location.reload();
  });
}
