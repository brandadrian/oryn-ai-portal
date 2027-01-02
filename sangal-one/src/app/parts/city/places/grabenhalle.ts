// Grabenhalle, Unterer Graben 17. Drawn by world/places/grabenhalle/, content in content/2027/grabenhalle.json
import { drawGrabenhalle } from '../../../../world/places/grabenhalle/grabenhalle';
import { content, measured } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

export function setup(): void {
  drawGrabenhalle(
    parts.placeTools.placeTools(),
    game.batch,
    { city: measured, darkTiles: parts.marketHouses.darkTiles, scene: parts.renderer.S },
    content.grabenhalle,
  );
}
