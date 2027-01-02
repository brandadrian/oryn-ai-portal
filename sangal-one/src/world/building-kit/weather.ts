// Traces of the weather on a wall: dirt below the eave and at the foot, pale stains, streaks below windows (FR-134)
import type { Opening } from '../../domain/city/front-openings';
import type { Random } from '../../shared/random';
import type { PictureArea } from './picture-area';
import { BAND_AREA, mirrored, STAIN_AREA, STREAK_AREAS, upsideDown } from './weather-pictures';

export interface WeatherLook {
  /** Number of large pale stains */
  stains: number;
  /** Share of the windows with a streak below */
  streaks: number;
}

export interface WeatheredWall {
  length: number;
  /** Where the plaster begins above the foot, for example above a shop */
  bottom: number;
  height: number;
  openings: readonly Opening[];
}

/** The plaster lies on the wall, the stains on the plaster, and both behind the windows */
export const WEATHER_OUT_M = { plaster: 0.004, stain: 0.007 };
const FOOT_M = 1.2;
const EAVE_M = 1.6;

/** `draw` puts one part of the shared picture on the wall. */
export function drawStains(
  { length, bottom, height, openings }: WeatheredWall,
  look: WeatherLook,
  random: Random,
  draw: (area: PictureArea, place: Opening) => void,
): void {
  const room = height - bottom;
  draw(BAND_AREA, { along: 0, up: bottom + FOOT_M / 2, width: length, height: FOOT_M });
  draw(upsideDown(BAND_AREA), { along: 0, up: height - EAVE_M / 2, width: length, height: EAVE_M });
  for (let i = 0; i < look.stains; i++) {
    const width = Math.min(length * 0.6, 2.5 + random() * 2.5);
    const tall = Math.min(room, 2 + random() * 3);
    const along = ((i + 0.5) / look.stains - 0.5) * (length - width);
    const up = bottom + tall / 2 + random() * (room - tall);
    draw(random() < 0.5 ? STAIN_AREA : mirrored(STAIN_AREA), { along, up, width, height: tall });
  }
  for (const { along, up, width, height: tall } of openings) {
    const isStreaked = random() < look.streaks;
    const sill = up - tall / 2;
    const streak = Math.min(0.8 + random() * 1.1, sill - bottom);
    const area = STREAK_AREAS[Math.floor(random() * STREAK_AREAS.length)];
    if (isStreaked && area && streak > 0)
      draw(area, { along, up: sill - streak / 2, width: width + 0.15, height: streak });
  }
}
