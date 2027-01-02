// The chosen level of quality and the place where the game goes on, see app/quality/
import { changeLevel, readLevel, takeSavedSpot } from '../../../quality/level-choice';
import { LEVELS, type LevelName, type QualityLevel } from '../../../quality/levels';
import type { Spot } from '../../../session-memory';
import { game } from '../state';

export { LEVELS };
export let LEVEL: LevelName;
export let DETAIL: QualityLevel;
/** Place of a game that was interrupted, null after an ordinary start */
export let savedSpot: Spot | null;

export function chooseLevel(name: LevelName): void {
  if (name !== LEVEL) changeLevel(name, { x: game.x, z: game.z, angle: game.a });
}

export function setup(): void {
  LEVEL = readLevel();
  DETAIL = LEVELS[LEVEL];
  savedSpot = takeSavedSpot();
}
