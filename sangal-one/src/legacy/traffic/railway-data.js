// SANGAL ONE · Appenzeller Bahn: track and stops now live in content/2027/rail.json; this keeps the old shape for the other scripts
import { content } from '../core/loaded-data.js';

export let RAIL_DATA;
export const railDataFrom = (rail) => {
  const [trogen, appenzell] = rail.lines;
  return {
    trogen: trogen.points,
    trogenKind: trogen.kinds,
    appenzell: appenzell.points,
    appenzellKind: appenzell.kinds,
    stops: rail.stops.map((s) => [s.name, s.x, s.z, s.outer, s.kind]),
    crossings: rail.crossings,
  };
};
export function setup() {
  RAIL_DATA = railDataFrom(content.rail);
}
