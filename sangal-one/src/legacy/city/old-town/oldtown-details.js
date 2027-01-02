// SANGAL ONE · Details of the old town, now in world/places/old-town/details/. This former script is only an adapter
// Paving and places: content/2027/old-town-paving.json and old-town-landmarks.json
import { content } from '../../core/loaded-data.js';
import { game } from '../../core/state.js';
import { drawAlongWalls } from '../../../world/places/old-town/details/along-walls';
import { drawOldTownDetails } from '../../../world/places/old-town/details/old-town-details';
import { eastSite } from './east-place-tools.js';
import { WERKFORM, Werk, wandRahmen } from './werk.js';

export { WERKFORM, Werk, wandRahmen };
// For every wall at a street in the area: draw(d, y, w, h, t, colour) puts a piece d metres in front of the wall
export function alongWalls(near, apart, draw) {
  drawAlongWalls(eastSite().tools, game.batch, near, apart, (piece) =>
    draw((d, y, w, h, t, c) => piece(d, y, [w, h, t], c)),
  );
}
export function setup() {
  drawOldTownDetails(eastSite(), content.oldTownPaving, content.oldTownLandmarks);
}
