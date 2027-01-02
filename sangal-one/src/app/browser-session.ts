import { SessionMemory, type Spot } from './session-memory';

const SAVE_INTERVAL_MS = 2000;

/** One memory per browser tab. It survives a page that the browser throws away. */
export const session = new SessionMemory(window.sessionStorage);

/**
 * Saves the place every two seconds while somebody plays. `currentSpot` returns null on the start screen.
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
    if (!isRestarting) session.forget();
  });
  canvas.addEventListener('webglcontextlost', () => {
    isRestarting = true;
    save();
    window.location.reload();
  });
}
