// SANGAL ONE · The known places of the year as one list (src/content)
import { content } from '../core/loaded-data.js';

export let hotspotList;
export function setup() {
  hotspotList = content.hotspots.groups.flatMap((group) => group.places);
}
