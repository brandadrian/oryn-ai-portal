// What stands and hangs on the raised platforms: benches, bins, ticket machines, posters, letters of the sectors
import type { PlatformThing } from '../../../content/schemas/station';
import { signPart } from './platform-pictures';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { ThingPlace } from './thing-place';

const WOOD = 0x9a6f43;
const IRON = 0x3f4549;
const STEEL = 0xa9adaf;
const BLUE = 0x1b4fa0;
const DARK = 0x22272b;
const WHITE = 0xe9e7df;
const SECTOR_UP_M = 3.05;
const SPEAKER_UP_M = 3.5;

/** Wooden slats on cast frames with arms, seats towards the tracks */
export function drawBench(place: ThingPlace): void {
  for (const out of [-0.16, -0.04, 0.08, 0.2]) place.box([0, 0.46, out], [2.2, 0.035, 0.1], WOOD);
  for (const up of [0.6, 0.72, 0.84]) place.box([0, up, -0.27 - (up - 0.6) * 0.25], [2.2, 0.1, 0.03], WOOD);
  for (const aside of [-1.02, 0, 1.02]) {
    place.box([aside, 0.42, 0.02], [0.05, 0.05, 0.5], IRON);
    place.box([aside, 0.2, 0.2], [0.05, 0.42, 0.05], IRON);
    place.box([aside, 0.44, -0.26], [0.05, 0.88, 0.05], IRON);
    place.box([aside, 0.66, 0], [0.05, 0.035, 0.46], IRON);
    place.box([aside, 0.56, 0.2], [0.04, 0.2, 0.04], IRON);
  }
}

/** Station bin with four openings, one for each kind of waste */
function drawBin(place: ThingPlace): void {
  const { platformSigns } = place.look.materials;
  place.box([0, 0.06, 0], [1.56, 0.1, 0.4], DARK);
  place.box([0, 0.62, 0], [1.6, 1.02, 0.44], STEEL);
  place.box([0, 1.15, 0], [1.68, 0.05, 0.52], IRON);
  for (let i = 0; i < 4; i++) {
    const aside = 0.6 - i * 0.4;
    place.box([aside, 0.46, 0.225], [0.36, 0.64, 0.015], IRON);
    place.face(
      platformSigns,
      { at: [aside, 0.96, 0.235], width: 0.34, height: 0.34, side: 1 },
      signPart.bin(i),
    );
  }
}

/** Turned away from the tracks, so that nobody queues at the edge */
function drawTicketMachine(place: ThingPlace): void {
  place.box([0, 0.06, 0], [1, 0.12, 0.6], DARK);
  place.box([0, 1, 0], [1, 1.8, 0.56], STEEL);
  place.box([0, 1.93, -0.05], [1.06, 0.08, 0.7], BLUE);
  place.face(
    place.look.materials.platformSigns,
    { at: [0, 1, -0.29], width: 0.96, height: 1.76, side: -1 },
    signPart.machine,
  );
}

/** Glass case with a timetable and a picture, on both sides */
function drawPoster(place: ThingPlace): void {
  for (const aside of [-0.98, 0.98]) place.box([aside, 1.1, 0], [0.08, 2.2, 0.08], IRON);
  place.box([0, 1.4, 0], [1.9, 1.02, 0.08], DARK);
  place.box([0, 2.08, 0], [1.96, 0.14, 0.12], BLUE);
  for (const side of [-1, 1] as const)
    place.face(
      place.look.materials.platformSigns,
      { at: [0, 1.4, side * 0.045], width: 1.84, height: 0.94, side },
      signPart.poster,
    );
}

function drawSector(place: ThingPlace, letter: string): void {
  place.box([0, SECTOR_UP_M, 0], [0.08, 0.5, 0.5], BLUE);
  place.hold(SECTOR_UP_M + 0.25);
  place.faceAlong(place.look.materials.platformSigns, SECTOR_UP_M, 0.46, signPart.sector(letter));
}

function drawLoudspeaker(place: ThingPlace): void {
  place.hold(SPEAKER_UP_M);
  for (const side of [-1, 1]) {
    place.box([side * 0.14, SPEAKER_UP_M, 0], [0.24, 0.16, 0.2], WHITE, side * 0.35);
    place.box([side * 0.26, SPEAKER_UP_M - 0.045, 0], [0.02, 0.2, 0.26], IRON, side * 0.35);
  }
}

/** What stands on the ground is in the way, with these radii */
const OBSTACLE_M = { bench: 0.6, bin: 0.5, ticketMachine: 0.55, poster: 0.4 };

function drawThing(place: ThingPlace, thing: PlatformThing): void {
  switch (thing.kind) {
    case 'bench':
      drawBench(place);
      break;
    case 'bin':
      drawBin(place);
      break;
    case 'ticketMachine':
      drawTicketMachine(place);
      break;
    case 'poster':
      drawPoster(place);
      break;
    case 'loudspeaker':
      drawLoudspeaker(place);
      break;
    case 'sector':
      drawSector(place, thing.letter);
  }
}

/** All things of the content on this tile. They are only shown close by */
export function drawPlatformThings(site: StationSite, look: StationLook): void {
  for (const thing of look.place.platformThings) {
    const [x, z] = site.grid.spot(...thing.at);
    if (!site.isMine(x, z)) continue;
    if (thing.kind in OBSTACLE_M) site.addObstacle(x, z, OBSTACLE_M[thing.kind as keyof typeof OBSTACLE_M]);
    site.later(() => {
      drawThing(new ThingPlace(site, look, thing), thing);
    });
  }
}
