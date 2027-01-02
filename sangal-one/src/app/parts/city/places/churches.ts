// Churches outside the old town. Drawn by world/places/churches/, content in content/2027/churches.json
import { setUpChurches } from '../../../../world/places/churches/churches';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  setUpChurches(parts.placeTools.placeTools(), parts.placeDistricts.placeDistricts(), content.churches);
}
