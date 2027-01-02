// SANGAL ONE · Former names for app/quality/: the chosen level and the place where the game goes on
import { changeLevel, readLevel, takeSavedSpot } from '../../../app/quality/level-choice';
import { LEVELS } from '../../../app/quality/levels';
import { game } from '../state.js';

export let LEVEL, DETAIL, savedSpot;
export { LEVELS };
export function chooseLevel(name) {
  if (name !== LEVEL) changeLevel(name, { x: game.x, z: game.z, angle: game.a });
}
export function setup() {
  LEVEL = readLevel();
  DETAIL = LEVELS[LEVEL];
  const spot = takeSavedSpot();
  savedSpot = spot && [0, spot.x, spot.z, spot.angle];
}
