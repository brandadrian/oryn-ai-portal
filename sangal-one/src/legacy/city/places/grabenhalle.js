// SANGAL ONE · Grabenhalle, Unterer Graben 17. Drawn by world/places/grabenhalle/, content in content/2027/grabenhalle.json
import { game } from '../../core/state.js';
import { content, measured } from '../../core/loaded-data.js';
import { S } from '../../core/renderer.js';
import { dunkleZiegel } from '../old-town/market-houses.js';
import { placeTools } from '../place-tools.js';
import { drawGrabenhalle } from '../../../world/places/grabenhalle/grabenhalle';
import { wallsOfMeasuredHouse } from '../../../world/places/measured-walls';

/** Walls of a measured house, moved onto its foremost face (also for blumenbergplatz.js) */
export const waende = (id) => wallsOfMeasuredHouse(measured, String(id));

export function setup() {
  drawGrabenhalle(
    placeTools(),
    game.batch,
    { city: measured, darkTiles: dunkleZiegel, scene: S },
    content.grabenhalle,
  );
}
