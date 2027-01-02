// Details of the old town, see world/places/old-town/details/. Places: content/2027/old-town-paving.json and old-town-landmarks.json
import { drawOldTownDetails } from '../../../../world/places/old-town/details/old-town-details';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  drawOldTownDetails(parts.eastPlaceTools.eastSite(), content.oldTownPaving, content.oldTownLandmarks);
}
