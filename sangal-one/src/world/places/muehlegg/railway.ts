import type { Site } from './site';
import { Slope, TRACK_M } from './slope';
import { drawTrack } from './track';
import { drawTunnel } from './tunnel';

/** Track on a narrow bridge over the brook, grey walkway, and tunnel mouth in the rock. The car moves, see ride/ */
export function drawRailway(site: Site): void {
  const slope = new Slope(site);
  drawTrack(site, slope);
  drawTunnel(site, slope);
  const outline = [
    slope.at(-1, -2.2),
    slope.at(TRACK_M, -2.2),
    slope.at(TRACK_M, 2.2),
    slope.at(-1, 2.2),
  ].map(([x, , z]) => [x, z] as const);
  site.south.solid(site.tile, outline);
}
