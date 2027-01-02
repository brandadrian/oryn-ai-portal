import type { Point } from '../../shared/geometry';
import type { GameWorld } from '../phone/game-world';

/** What the training needs from the rest of the game. The former scripts hand it in. */
export interface FootballWorld extends Pick<
  GameWorld,
  'kit' | 'groundAt' | 'clearanceAt' | 'say' | 'createStandIn'
> {
  /** `direction` as in `directionTo`, `pace` in metres per second. */
  player: () => Point & { direction: number; pace: number; isOnFoot: boolean };
  /** True as soon as the ground around the place is loaded. */
  isLoaded: (place: Point) => boolean;
  /** Shows the player's leg during a kick, 0 to 1. */
  showPlayerKick: (progress: number) => void;
}
