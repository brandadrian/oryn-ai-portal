// SANGAL ONE · Abbey quarter by hand, now in world/places/old-town/abbey/. This former script is only an adapter
// Places of the buildings: content/2027/abbey.json
import { content } from '../../core/loaded-data.js';
import { drawAbbey } from '../../../world/places/old-town/abbey/abbey';
import { eastSite } from './east-place-tools.js';

export function setup() {
  drawAbbey(eastSite(), content.abbey);
}
