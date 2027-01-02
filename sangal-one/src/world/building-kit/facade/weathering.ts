// Plaster, stains and flower boxes on the houses of the building kit (FR-134)
import { isPlaster } from '../facade-materials';
import { drawWallPicture } from '../picture-area';
import { drawStains, WEATHER_OUT_M } from '../weather';
import { PLASTER_M } from '../weather-pictures';
import type { FacadeSite } from './facade-site';

/** Narrower walls are mostly hidden between houses */
const NARROWEST_M = 3;

/** Smooth plaster has a picture too, walls of glass, brick or one colour do not. */
function isPlastered({ style, kit }: FacadeSite): boolean {
  const { wall } = style;
  const isStone = wall === kit.materials.stoneWall || wall === kit.materials.churchWall;
  return (
    !isStone && 'map' in wall && wall.map !== null && isPlaster(wall.map as Parameters<typeof isPlaster>[0])
  );
}

export function drawWeathering(site: FacadeSite): void {
  const { kit, frame, height, ground, hasShop, openings, random } = site;
  const { weather, cityLook } = kit;
  const { length } = frame;
  if (!weather || !cityLook || length < NARROWEST_M || !isPlastered(site)) return;
  const bottom = hasShop ? ground : 0;
  const repeat = [length / PLASTER_M, (height - bottom) / PLASTER_M] as const;
  frame.face(weather.plaster, [-length / 2, length / 2], [bottom, height], WEATHER_OUT_M.plaster, repeat);
  const look = { stains: Math.round((length / 10) * cityLook.stainsPer10m), streaks: cityLook.streaks };
  drawStains({ length, bottom, height, openings }, look, random, (area, { along, up, ...size }) => {
    const place = [along, up, WEATHER_OUT_M.stain] as const;
    drawWallPicture(frame, { material: weather.stains, area }, place, [size.width, size.height]);
  });
  drawFlowerBoxes(site, cityLook.flowers);
}

/** Only below windows of the upper floors, and not on houses that are described by hand */
function drawFlowerBoxes(
  { frame, wall, style, ground, height, openings, random }: FacadeSite,
  share: { fronts: number; windows: number },
): void {
  const isHome = style.kind === 'town' || style.kind === 'timber';
  if (!wall.isAtStreet || !isHome || style.isOwn || random() >= share.fronts) return;
  for (const { along, up, width, height: tall } of openings) {
    const isUpstairs = up > ground && up < height;
    if (isUpstairs && random() < share.windows)
      frame.part('flowerBox', [along, up - tall / 2, 0.06], [width + 0.1, 1, 1]);
  }
}
