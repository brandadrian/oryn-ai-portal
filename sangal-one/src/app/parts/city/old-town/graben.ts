// Oberer Graben, see world/places/old-town/graben/. Rows, shops, crossings and the small park: content/2027/graben.json
import { drawGraben } from '../../../../world/places/old-town/graben/graben';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  drawGraben(parts.eastPlaceTools.eastSite(), content.graben);
}
