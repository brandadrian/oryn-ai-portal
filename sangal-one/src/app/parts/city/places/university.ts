// University on the Rosenberg. Drawn by world/places/university/, content in content/2027/university.json
import { setUpUniversity } from '../../../../world/places/university/university';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  setUpUniversity(parts.placeTools.placeTools(), parts.placeDistricts.placeDistricts(), content.university);
}
