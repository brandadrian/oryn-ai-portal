// Drinking fountain made of one block of stone, with a basin cut into it and a spout of metal
import type { ParkContent } from '../../../content/schemas/station-parks';
import { radians } from '../../../domain/city/stand-places';
import { createRunningWater } from './running-water';
import { colorOf, placeOn, POST, type ParkSite } from './park-site';

const RIM_M = 0.16;
const DEPTH_M = 0.34;
const WATER_BELOW_RIM_M = 0.09;
const SPOUT = { height: 0.52, reach: 0.34, color: 0x8b8f8e };
const GROUT = 0x8f8b80;
const WET = 0x4b5552;

export function drawFountain(site: ParkSite, fountain: ParkContent['fountain']): void {
  const { at, length, width, height } = fountain;
  const turn = radians(fountain.turn);
  const stone = colorOf(fountain.stone);
  const { place, ground } = placeOn(site, at, turn);
  const top = ground + height;
  const inside = [length - 2 * RIM_M, width - 2 * RIM_M] as const;

  // A slab below, so that the gravel does not touch the block
  place.box([0, ground + 0.02, 0], [length + 0.7, 0.1, width + 0.7], GROUT);
  place.box([0, ground + (height - DEPTH_M) / 2, 0], [length, height - DEPTH_M, width], stone);
  for (const side of [-1, 1]) {
    const middle = top - DEPTH_M / 2;
    place.box([0, middle, side * (width / 2 - RIM_M / 2)], [length, DEPTH_M, RIM_M], stone);
    place.box([side * (length / 2 - RIM_M / 2), middle, 0], [RIM_M, DEPTH_M, inside[1]], stone);
  }
  place.box([0, top - DEPTH_M + 0.01, 0], [inside[0], 0.02, inside[1]], WET);

  // The spout stands on the back rim and bends over the water
  const back = -width / 2 + RIM_M / 2;
  const mouth = top + SPOUT.height - 0.06;
  place.part(POST, [0, top + SPOUT.height / 2, back], [0.07, SPOUT.height, 0.07], SPOUT.color);
  place.box([0, top + SPOUT.height, back + SPOUT.reach / 2], [0.055, 0.055, SPOUT.reach], SPOUT.color);
  place.part(POST, [0, mouth, back + SPOUT.reach], [0.06, 0.1, 0.06], SPOUT.color);

  const water = createRunningWater({
    size: inside,
    mouth: [SPOUT.height + WATER_BELOW_RIM_M - 0.1, back + SPOUT.reach],
    reach: 0.16,
  });
  water.position.set(at[0], top - WATER_BELOW_RIM_M, at[1]);
  water.rotation.y = turn;
  site.group.add(water);
  place.solid(site.tile, [-length / 2, length / 2], [-width / 2, width / 2]);
}
