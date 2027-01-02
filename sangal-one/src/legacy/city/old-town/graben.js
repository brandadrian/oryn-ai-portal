// SANGAL ONE · Oberer Graben, now in world/places/old-town/graben/. This former script is only an adapter
// Rows, shops, crossings and the small park: content/2027/graben.json
import { content } from '../../core/loaded-data.js';
import { drawGraben } from '../../../world/places/old-town/graben/graben';
import { eastSite } from './east-place-tools.js';

export function setup() {
  drawGraben(eastSite(), content.graben);
}
