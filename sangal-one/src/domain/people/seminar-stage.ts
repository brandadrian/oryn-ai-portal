import type { CampusPerson, CampusStage } from '../../content/schemas/campus-people';
import { distanceBetween, directionTo, LineFrame, turnBetween, type Point } from '../../shared/geometry';

const LECTERN_RADIUS = 0.4;
const PROJECTOR_RADIUS = 0.35;
const SCREEN_RADIUS = 0.5;
const TRIPOD_RADIUS = 0.3;
/** Half the distance between the two feet of the screen. */
export const SCREEN_FOOT_M = 1.1;
/** Closer than this the people turn to the player. */
const ATTENTION_M = 9;

export interface Spot {
  along: number;
  across: number;
}

export const stageFrame = ({ origin, direction }: CampusStage): LineFrame =>
  new LineFrame(origin, direction.x, direction.z);

/** Turn of everything that stands straight on the stage. */
export const stageTurn = ({ direction }: CampusStage): number => Math.atan2(-direction.z, direction.x);

/** What the player cannot walk through: the furniture first, then the people. */
export function stageObstacles(
  stage: CampusStage,
  people: readonly CampusPerson[],
): { place: Point; radius: number }[] {
  const frame = stageFrame(stage);
  const at = ({ along, across }: Spot, radius: number, aside = 0) => ({
    place: frame.pointAt(along + aside, across),
    radius,
  });
  return [
    at(stage.lectern, LECTERN_RADIUS),
    at(stage.projector, PROJECTOR_RADIUS),
    at(stage.screen, TRIPOD_RADIUS, -SCREEN_FOOT_M),
    at(stage.screen, SCREEN_RADIUS),
    at(stage.screen, TRIPOD_RADIUS, SCREEN_FOOT_M),
    ...people.map(({ id, radius }) => at(stage.places[id], radius)),
  ];
}

/** How far somebody has to turn to look at the player, 0 when the player is too far away. */
export function turnToPlayer(place: Point, facing: number, player: Point): number {
  return distanceBetween(place, player) < ATTENTION_M ? turnBetween(facing, directionTo(place, player)) : 0;
}
