// The fountains of the parks: a block of stone with a spout, a round basin with a figure, and water for a sculpture
import type { FountainContent, ParkContent } from '../../../content/schemas/station-parks';
import { radians } from '../../../domain/city/stand-places';
import { createBasinWater, createRunningFilm } from './running-water';
import { addJugGirl } from './statue';
import { colorOf, DISC, placeOn, POST, type ParkSite } from './park-site';

const RIM_M = 0.16;
const RIM_BLOCKS = 28;
const DEPTH_M = 0.34;
const WATER_BELOW_RIM_M = 0.09;
const SPOUT = { height: 0.52, reach: 0.34, color: 0x8b8f8e };
const GROUT = 0x8f8b80;
const WET = 0x4b5552;

function drawBlock(site: ParkSite, fountain: FountainContent<'block'>): void {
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

  const jet = {
    height: SPOUT.height + WATER_BELOW_RIM_M - 0.1,
    from: back + SPOUT.reach,
    reach: 0.16,
    turn: 0,
  };
  const water = createBasinWater({ length: inside[0], width: inside[1] }, [jet]);
  water.position.set(at[0], top - WATER_BELOW_RIM_M, at[1]);
  water.rotation.y = turn;
  site.group.add(water);
  place.solid(site.tile, [-length / 2, length / 2], [-width / 2, width / 2]);
}

function drawRound(site: ParkSite, fountain: FountainContent<'round'>): void {
  const { at, turn, radius, height, figure, jets } = fountain;
  const stone = colorOf(fountain.stone);
  const { place, ground } = placeOn(site, at, radians(turn));
  const top = ground + height;
  const wide = 2 * radius;
  // The lawn is not level: the step reaches deep enough down on the low side
  place.part(DISC, [0, ground - 0.15, 0], [wide + 1.4, 0.7, wide + 1.4], GROUT);
  place.part(DISC, [0, ground + 0.15, 0], [wide, 0.2, wide], stone);
  // The rim is made of blocks, each a little longer than its share of the circle
  const middle = radius - RIM_M;
  for (let block = 0; block < RIM_BLOCKS; block++) {
    const angle = (block / RIM_BLOCKS) * 2 * Math.PI;
    place.box(
      [middle * Math.sin(angle), ground + height / 2, middle * Math.cos(angle)],
      [(2 * Math.PI * radius * 1.02) / RIM_BLOCKS, height, 2 * RIM_M],
      stone,
      0,
      angle,
    );
  }
  place.part(DISC, [0, ground + 0.27, 0], [wide - 4 * RIM_M, 0.04, wide - 4 * RIM_M], WET);

  const foot = ground + figure.plinth;
  place.part(DISC, [0, ground + figure.plinth / 2, 0], [0.75, figure.plinth, 0.75], stone);
  place.part(DISC, [0, foot - 0.05, 0], [0.9, 0.12, 0.9], stone);
  addJugGirl(site, { at, turn, foot, height: figure.height, color: figure.color });

  const level = top - WATER_BELOW_RIM_M;
  const water = createBasinWater(
    { radius: radius - 2 * RIM_M },
    Array.from({ length: jets }, (_, jet) => ({
      height: foot - 0.2 - level,
      from: 0.37,
      reach: 0.55,
      turn: ((jet + 0.5) / jets) * 2 * Math.PI,
    })),
  );
  water.position.set(at[0], level, at[1]);
  water.rotation.y = radians(turn);
  site.group.add(water);
  site.tools.addObstacle({ x: at[0], z: at[1] }, radius);
}

/** The station draws the sculpture and keeps the player out of it */
function addFilm(site: ParkSite, fountain: FountainContent<'sculpture'>): void {
  const { at, turn } = fountain;
  const film = createRunningFilm(fountain);
  film.position.set(at[0], site.tools.groundAt(...at) + 0.05, at[1]);
  film.rotation.y = radians(turn);
  site.group.add(film);
}

export function drawFountain(site: ParkSite, fountain: ParkContent['fountain']): void {
  if (fountain.kind === 'block') drawBlock(site, fountain);
  else if (fountain.kind === 'round') drawRound(site, fountain);
  else addFilm(site, fountain);
}
