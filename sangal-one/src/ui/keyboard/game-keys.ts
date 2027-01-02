import { tourStop } from '../../domain/controls/tour-keys';

export interface GameKeysHost {
  /** True on the start screen and while the settings are open. */
  isLocked: () => boolean;
  isGuideOpen: () => boolean;
  isInfoOpen: () => boolean;
  isMapOpen: () => boolean;
  /** Keys that are held steer the player. */
  setKey: (code: string, isDown: boolean) => void;
  releaseKeys: () => void;
  toggleGuide: () => void;
  toggleInfo: () => void;
  showStart: () => void;
  toggleMap: () => void;
  closeMap: () => void;
  hop: () => void;
  enterVehicle: () => void;
  /** Drive a bus oneself, or change the view in it */
  secondRide: () => void;
  goToTourStop: (index: number) => void;
}

/** Actions that only work while the map does not cover the game. */
const createGameActions = (host: GameKeysHost): Partial<Record<string, () => void>> => ({
  Space: host.hop,
  KeyE: host.enterVehicle,
  KeyF: host.secondRide,
});

const createActions = (host: GameKeysHost): Partial<Record<string, () => void>> => ({
  Escape: host.closeMap,
  KeyM: host.toggleMap,
  KeyR: host.showStart,
});

/** The keyboard: windows, map, tour and everything that steers the player. */
export function attachGameKeys(host: GameKeysHost): void {
  const gameActions = createGameActions(host);
  const actions = createActions(host);
  const act = (code: string) => {
    const stop = tourStop(code);
    if (stop !== null) host.goToTourStop(stop);
    else if (!host.isMapOpen()) gameActions[code]?.();
    actions[code]?.();
  };
  window.addEventListener('keydown', (event) => {
    const { code, repeat } = event;
    if (host.isLocked()) return;
    if (code === 'KeyL' && !repeat && !host.isInfoOpen()) {
      // The window puts the cursor into its search field, the letter of the key must not follow
      event.preventDefault();
      host.toggleGuide();
      return;
    }
    if (host.isGuideOpen()) return;
    if (code === 'KeyI' && !repeat) {
      host.toggleInfo();
      return;
    }
    if (host.isInfoOpen()) return;
    host.setKey(code, true);
    if (!repeat) act(code);
  });
  window.addEventListener('keyup', ({ code }) => {
    host.setKey(code, false);
  });
  window.addEventListener('blur', host.releaseKeys);
}
