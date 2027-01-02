// SANGAL ONE · Universität auf dem Rosenberg
// Adapter: the campus is drawn in world/places/university/, its content is in content/2027/university.json
import { content } from '../../core/loaded-data.js';
import { setUpUniversity } from '../../../world/places/university/university';
import { placeTools } from '../place-tools.js';
import { placeDistricts } from '../place-districts.js';

export { campusAt } from '../../../world/places/university/campus';

export function setup() {
  setUpUniversity(placeTools(), placeDistricts(), content.university);
}
