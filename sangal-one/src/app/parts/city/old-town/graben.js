// SANGAL ONE · Oberer Graben, now in world/places/old-town/graben/. This former script is only an adapter
// Rows, shops, crossings and the small park: content/2027/graben.json
import { parts } from '../../parts';
import { content } from '../../core/loaded-data';
import { drawGraben } from '../../../../world/places/old-town/graben/graben';

export function setup() {
  drawGraben(parts.eastPlaceTools.eastSite(), content.graben);
}
