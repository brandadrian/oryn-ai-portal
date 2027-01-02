// SANGAL ONE · Abbey quarter by hand, now in world/places/old-town/abbey/. This former script is only an adapter
// Places of the buildings: content/2027/abbey.json
import { parts } from '../../parts.js';
import { content } from '../../core/loaded-data.js';
import { drawAbbey } from '../../../world/places/old-town/abbey/abbey';

export function setup() {
  drawAbbey(parts.eastPlaceTools.eastSite(), content.abbey);
}
