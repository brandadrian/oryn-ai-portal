// SANGAL ONE · Kirchen ausserhalb der Altstadt: St. Leonhard, Linsebühl, St. Otmar, Christuskirche
// Adapter: the churches are drawn in world/places/churches/, their content is in content/2027/churches.json
import { content } from '../../core/loaded-data.js';
import { setUpChurches } from '../../../world/places/churches/churches';
import { placeTools } from '../place-tools.js';
import { placeDistricts } from '../place-districts.js';

export function setup() {
  setUpChurches(placeTools(), placeDistricts(), content.churches);
}
