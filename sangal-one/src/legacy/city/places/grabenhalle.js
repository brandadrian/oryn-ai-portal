// SANGAL ONE · Grabenhalle, Unterer Graben 17. Drawn by world/places/grabenhalle/, content in content/2027/grabenhalle.json
import { parts } from '../../parts.js';
import { game } from '../../core/state.js';
import { content, measured } from '../../core/loaded-data.js';
import { drawGrabenhalle } from '../../../world/places/grabenhalle/grabenhalle';
import { wallsOfMeasuredHouse } from '../../../world/places/measured-walls';

/** Walls of a measured house, moved onto its foremost face (also for blumenbergplatz.js) */
export const waende = (id) => wallsOfMeasuredHouse(measured, String(id));

export function setup() {
  drawGrabenhalle(
    parts.placeTools.placeTools(),
    game.batch,
    { city: measured, darkTiles: parts.marketHouses.dunkleZiegel, scene: parts.renderer.S },
    content.grabenhalle,
  );
}
