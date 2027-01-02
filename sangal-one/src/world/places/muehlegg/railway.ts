import { drawCar } from './car';
import type { CarMaterials } from './materials';
import type { Site } from './site';
import { Slope, TRACK_M } from './slope';
import { drawTrack } from './track';
import { drawTunnel } from './tunnel';

/** Track on a narrow bridge over the brook, grey walkway, red car and tunnel mouth in the rock */
export function drawRailway(site: Site, materials: CarMaterials): void {
  const slope = new Slope(site);
  drawTrack(site, slope);
  drawTunnel(site, slope);
  drawCar(site, slope, materials);
  const outline = [
    slope.at(-1, -2.2),
    slope.at(TRACK_M, -2.2),
    slope.at(TRACK_M, 2.2),
    slope.at(-1, 2.2),
  ].map(([x, , z]) => [x, z] as const);
  site.south.solid(site.tile, outline);
}
