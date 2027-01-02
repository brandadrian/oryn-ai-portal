// SANGAL ONE · Universität auf dem Rosenberg
// Adapter: the campus is drawn in world/places/university/, its content is in content/2027/university.json
import { parts } from '../../parts.js';
import { content } from '../../core/loaded-data.js';
import { setUpUniversity } from '../../../world/places/university/university';

export { campusAt } from '../../../world/places/university/campus';

export function setup() {
  setUpUniversity(parts.placeTools.placeTools(), parts.placeDistricts.placeDistricts(), content.university);
}
