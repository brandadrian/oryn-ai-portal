import { drawHangingSigns, drawPlatformEdges, drawPlatformFurniture } from './platform-furniture';
import { drawPlatformRoofs } from './platform-roofs';
import { drawSlabs } from './platform-slab-view';
import { drawPlatformThings } from './platform-things';
import type { DrawStationPart } from './station-look';
import { drawTrackSigns } from './track-signs';
import { drawTrainHall } from './train-hall';

/** Platforms, their roofs and the great hall, signs, clocks and benches */
export const drawPlatforms: DrawStationPart = (site, look) => {
  drawPlatformEdges(site, look.place.platforms);
  drawSlabs(site, look);
  drawPlatformFurniture(site);
  drawPlatformThings(site, look);
  drawHangingSigns(site, look);
  drawPlatformRoofs(site, look);
  drawTrainHall(site, look);
  drawTrackSigns(site, look);
};
