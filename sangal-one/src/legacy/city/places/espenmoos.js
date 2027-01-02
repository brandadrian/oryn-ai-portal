// SANGAL ONE · Espenmoos: früheres Stadion, heute Sportanlage
// Adapter: the ground is drawn in world/places/espenmoos/, its content is in content/2027/espenmoos.json
import { trainingObstacles } from '../../../app/football/training-feature';
import { content } from '../../core/loaded-data.js';
import { setUpEspenmoos } from '../../../world/places/espenmoos/espenmoos';
import { placeTools } from '../place-tools.js';
import { placeDistricts } from '../place-districts.js';

export function setup() {
  setUpEspenmoos(placeTools(), placeDistricts(), content.espenmoos, () =>
    trainingObstacles(content.football),
  );
}
