// Espenmoos, the former stadium. Drawn by world/places/espenmoos/, content in content/2027/espenmoos.json
import { setUpEspenmoos } from '../../../../world/places/espenmoos/espenmoos';
import { trainingObstacles } from '../../../football/training-feature';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  setUpEspenmoos(
    parts.placeTools.placeTools(),
    parts.placeDistricts.placeDistricts(),
    content.espenmoos,
    () => trainingObstacles(content.football),
  );
}
