import type { Position } from '../../../shared/geometry';
import type { StationContent } from '../../../content/schemas/station';
import { sharedLiveBoard } from '../../transit/live-board';
import { signPart } from './platform-pictures';
import { pictureFace } from './platform-slab-view';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

type BusStop = StationContent['busStops'][number];

const HALF_WIDTH_M = 2.7;
const BAY_M = 4;
/** Pillars stand on the side of the waiting people */
const PILLARS_M = 1.1;
const RIBS_PER_BAY = 3;
const FASCIA_M = 0.2;
const WOOD = 0x8d6840;
const PILLAR = 0xb9c0be;
const WHITE_STEEL = 0xe3e7e4;
const IRON = 0x4a5054;
const DARK = 0x22282b;
const BLUE = 0x1b4fa0;
const KERB = 0xcfcabe;
/** As in content/2027/buses.json */
const STOP_NAME = 'St. Gallen Bahnhof';
const DISPLAY = { width: 1.6, height: 0.8, below: 0.85 };
const WHOLE = [0, 0, 1, 1] as const;

/** Four metres of a roof */
interface Bay {
  site: StationSite;
  look: StationLook;
  stop: BusStop;
  ground: number;
  start: number;
  end: number;
  /** On the roof: along the tracks, from -1 to 1 across it, and up */
  at: (along: number, share: number, up: number) => Position;
}

/** Glass pane behind a bench of slats */
function drawShelter({ site, look, stop, ground, start, end }: Bay): void {
  const { across, side } = stop;
  const at = (along: number, y: number): Position =>
    site.grid.position(along, across + side * PILLARS_M, ground + y);
  const [from, to] = [start + 0.3, end - 0.3];
  site.quad(look.materials.clearGlass, [at(from, 0.25), at(to, 0.25), at(to, 2.5), at(from, 2.5)]);
  for (const y of [0.22, 2.52]) site.rod(at(from, y), at(to, y), 0.06, PILLAR);
  const middle = (start + end) / 2;
  site.later(() => {
    for (const out of [0.35, 0.49, 0.63, 0.77])
      site.box([middle, across + side * out, 0.48], [3, 0.05, 0.11], WOOD);
    for (const aside of [-1.2, 0, 1.2])
      site.box([middle + aside, across + side * 0.56, 0.23], [0.07, 0.46, 0.5], IRON);
  });
}

function drawPoster({ site, look, stop, ground, start, end }: Bay, index: number): void {
  const { across, side } = stop;
  const middle = (start + end) / 2 - 0.9;
  site.box([middle + 0.9, across + side * 1.1, 1.35], [1.25, 2, 0.14], 0x3b4347);
  for (const face of [-1, 1]) {
    const at = (along: number, y: number): Position => {
      const [x, z] = site.grid.spot(middle + 0.9 - face * along, across + side * 1.1 + face * 0.09);
      return [x, ground + y, z];
    };
    const left = (index >> 1) % 2 ? 0.5 : 0;
    site.triangle(
      look.materials.poster,
      [at(-0.52, 0.5), at(0.52, 0.5), at(0.52, 2.2)],
      [left, 0, left + 0.5, 0, left + 0.5, 1],
    );
    site.triangle(
      look.materials.poster,
      [at(-0.52, 0.5), at(0.52, 2.2), at(-0.52, 2.2)],
      [left, 0, left + 0.5, 1, left, 1],
    );
  }
}

/** Live departures on a dark display under the roof and the letter of the stop, both read along the street */
function drawDisplay({ site, look, stop, start, at }: Bay): void {
  const { platformSigns } = look.materials;
  const board = sharedLiveBoard(STOP_NAME, { bus: STOP_NAME, kerbs: stop.kerbs });
  const { turn } = site.grid;
  const along = start + 0.8;
  const [displayAt, letterAt] = [0, stop.side * 0.75];
  const facing = (
    share: number,
    material: StationLook['materials']['plain'],
    size: readonly [number, number],
    picture: readonly [number, number, number, number],
  ) => {
    const [half, tall] = [size[0] / 2 / HALF_WIDTH_M, size[1] / 2];
    for (const face of [-1, 1]) {
      const corner = (out: number, up: number): Position => {
        const [x, , z] = at(along + face * 0.065, share + face * out * half, 0);
        return [x, at(along, share, up * tall - DISPLAY.below)[1], z];
      };
      pictureFace(site, material, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], picture);
    }
  };
  site.part(
    'stBox',
    at(along, displayAt, -DISPLAY.below),
    [0.12, DISPLAY.height + 0.06, DISPLAY.width + 0.06],
    turn,
    DARK,
  );
  site.part('stBox', at(along, letterAt, -DISPLAY.below), [0.1, 0.56, 0.56], turn, BLUE);
  site.later(() => {
    facing(displayAt, board.material, [DISPLAY.width, DISPLAY.height], WHOLE);
    facing(letterAt, platformSigns, [0.5, 0.5], signPart.sector(stop.letter));
    for (const share of [-0.2, 0.2, letterAt])
      site.rod(at(along, share, -0.1), at(along, share, 0.45 - DISPLAY.below), 0.04, IRON);
  });
}

function drawPillar({ site, stop, ground, start, at }: Bay): void {
  const { across, side } = stop;
  const height = at(start, (side * PILLARS_M) / HALF_WIDTH_M, -0.12)[1] - ground;
  site.box([start, across + side * PILLARS_M, height / 2], [0.46, height, 0.26], PILLAR);
  site.box([start, across + side * PILLARS_M, 0.06], [0.6, 0.12, 0.4], IRON);
  const [x, z] = site.grid.spot(start, across + side * PILLARS_M);
  site.addObstacle(x, z, 0.4);
}

/** Milky glass on white ribs, with a slim frame around it */
function drawRoof({ site, look, stop, start, end, at }: Bay): void {
  const { roofGlass, flatGrey } = look.materials;
  const frame = (from: Position, to: Position): void => {
    const low = ([x, y, z]: Position): Position => [x, y - FASCIA_M, z];
    site.quad(flatGrey, [low(from), low(to), to, from]);
  };
  site.quad(roofGlass, [at(start, -1, 0), at(end, -1, 0), at(end, 1, 0), at(start, 1, 0)], 3, 1);
  for (const share of [-1, 1]) frame(at(start, share, 0.03), at(end, share, 0.03));
  if (start === stop.from) frame(at(start, -1, 0.03), at(start, 1, 0.03));
  if (Math.abs(end - stop.to) < 0.01) frame(at(end, -1, 0.03), at(end, 1, 0.03));
  const beam = (stop.side * PILLARS_M) / HALF_WIDTH_M;
  site.rod(at(start, beam, -0.2), at(end, beam, -0.2), 0.22, WHITE_STEEL);
  site.later(() => {
    for (let rib = 0; rib < RIBS_PER_BAY; rib++) {
      const along = start + ((end - start) * rib) / RIBS_PER_BAY;
      site.rod(at(along, -0.98, -0.08), at(along, 0.98, -0.08), 0.11, WHITE_STEEL);
    }
  });
}

function drawBay(bay: Bay, index: number, count: number): void {
  drawRoof(bay);
  if (index > 0) drawPillar(bay);
  if (index === 1 || index === count - 2) drawDisplay(bay);
  if (index === 0 || index === count - 1) return;
  if (index % 3 === 2) drawPoster(bay, index);
  else drawShelter(bay);
}

/** Glass roof of a bus stop, rising towards one end, with pillars, benches, displays and the kerb */
export function drawBusStop(site: StationSite, look: StationLook, stop: BusStop): void {
  const { from, to, across, side } = stop;
  const rise = (along: number): number =>
    4.15 + 0.9 * Math.pow(Math.max(0, ((along - from) / (to - from)) * 2 - 1), 2);
  const count = Math.round((to - from) / BAY_M);
  for (let i = 0; i < count; i++) {
    const start = from + (i * (to - from)) / count;
    const end = from + ((i + 1) * (to - from)) / count;
    const [x, z] = site.grid.spot((start + end) / 2, across);
    if (!site.isMine(x, z)) continue;
    const ground = site.groundAt(x, z);
    const at = (along: number, share: number, up: number): Position =>
      site.grid.position(
        along,
        across + share * HALF_WIDTH_M,
        ground + rise(along) + share * side * 0.3 + up,
      );
    drawBay({ site, look, stop, ground, start, end, at }, i, count);
  }
  // Kerb of light concrete
  for (let along = from - 3; along < to + 3; along += 4)
    for (const edge of [-1, 1]) site.box([along + 2, across + edge * 3.9, 0.06], [4, 0.2, 0.35], KERB);
}
