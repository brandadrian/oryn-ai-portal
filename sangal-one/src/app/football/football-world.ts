import type { Point } from '../../shared/geometry';
import type { MissionGameLink } from '../missions/missions-feature';
import type { GameWorld } from '../phone/game-world';

/** A camera that stands still. */
export interface FixedView extends Point {
  y: number;
  pitch: number;
  yaw: number;
  /** Tangent of half the picture angle */
  halfHeight: number;
}

/** What the training needs from the rest of the game. The parts hand it in. */
export interface FootballWorld extends Pick<
  GameWorld,
  'kit' | 'groundAt' | 'clearanceAt' | 'say' | 'createStandIn'
> {
  /** `pace` in metres per second. */
  player: () => Point & { pace: number; isOnFoot: boolean };
  /** True as soon as the ground around the place is loaded. */
  isLoaded: (place: Point) => boolean;
  /** Keeps the player at a place, `direction` 0 looks south, a quarter turn east. */
  holdPlayer: (place: Point, direction: number) => void;
  /** Lets go of all keys and puts the phone away. */
  releaseControls: () => void;
  /** The camera stands still there, `null` is the usual one behind the player. */
  showView: (view: FixedView | null) => void;
  /** Shows the player's leg during a kick, 0 to 1. */
  showPlayerKick: (progress: number) => void;
  mission: MissionGameLink;
}
