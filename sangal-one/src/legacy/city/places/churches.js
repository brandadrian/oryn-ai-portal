// SANGAL ONE · Kirchen ausserhalb der Altstadt: St. Leonhard, Linsebühl, St. Otmar, Christuskirche
// Adapter: the churches are drawn in world/places/churches/, their content is in content/2027/churches.json
import { parts } from '../../parts.js';
import { content } from '../../core/loaded-data.js';
import { setUpChurches } from '../../../world/places/churches/churches';

export function setup() {
  setUpChurches(parts.placeTools.placeTools(), parts.placeDistricts.placeDistricts(), content.churches);
}
