// SANGAL ONE · Rules of the chase: notice, run after the player, give up, walk home. Knows nothing about drawing
// Thin adapter: the rules are in src/domain/chase
export {
  CHASE,
  chaseStates,
  distanceBetween,
  enterState,
  nextTarget,
  startChase,
  stepTowards,
  turnTowards,
  updateChase,
} from '../../../../domain/chase/chase';
export function setup() {}
