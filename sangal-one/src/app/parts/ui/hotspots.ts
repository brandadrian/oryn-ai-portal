// The known places of the year as one list
import type { Hotspot } from '../../../content/schemas/hotspots';
import { content } from '../core/loaded-data';

export let hotspotList: readonly Hotspot[];

export function setup(): void {
  hotspotList = content.hotspots.groups.flatMap((group) => group.places);
}
