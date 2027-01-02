// Abbey quarter, see world/places/old-town/abbey/. Places of the buildings: content/2027/abbey.json
import { drawAbbey } from '../../../../world/places/old-town/abbey/abbey';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  drawAbbey(parts.eastPlaceTools.eastSite(), content.abbey);
}
