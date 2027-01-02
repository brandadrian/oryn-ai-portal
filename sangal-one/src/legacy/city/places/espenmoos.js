// SANGAL ONE · Espenmoos: früheres Stadion, heute Sportanlage
// Adapter: the ground is drawn in world/places/espenmoos/, its content is in content/2027/espenmoos.json
import { parts } from '../../parts.js';
import { trainingObstacles } from '../../../app/football/training-feature';
import { content } from '../../core/loaded-data.js';
import { setUpEspenmoos } from '../../../world/places/espenmoos/espenmoos';

export function setup() {
  setUpEspenmoos(
    parts.placeTools.placeTools(),
    parts.placeDistricts.placeDistricts(),
    content.espenmoos,
    () => trainingObstacles(content.football),
  );
}
