// Raised platform: edge of concrete that juts out over a dark wall, white ribs for the blind, asphalt, a gentle slope
import type { Position } from '../../../shared/geometry';
import { islandSlabs } from '../../../domain/levels/platform-island';
import {
  slabHeight,
  slabPieces,
  type PlatformSlab,
  type SlabPiece,
} from '../../../domain/levels/platform-slab';
import type { StationContent } from '../../../content/schemas/station';
import {
  asphaltShares,
  GROUND_REPEAT_M,
  groundShare,
  KNOBS,
  RIBS,
  type PicturePart,
} from './platform-pictures';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

const CONCRETE = 0xbdb8ad;
const WALL = 0x6a6761;
const OVERHANG_M = 0.12;
const SLAB_THICK_M = 0.14;
/** The sides reach this far below the top, into the ground */
const SIDE_M = 0.75;
const PIECE_M = 5;
/** Guide lines and their fields lie this much above the asphalt */
const PAINT_M = 0.008;
const GUIDE = { width: 0.52, ribsFromEdge: 0.47, ribsWidth: 0.56 };

/** Parts of one platform and where guide lines cross it */
interface RaisedPlatform {
  slabs: PlatformSlab[];
  guides: readonly number[];
}

/** The platform along the building and those between two tracks */
const raisedPlatforms = ({
  platform,
  islands,
}: Pick<StationContent, 'platform' | 'islands'>): RaisedPlatform[] => [
  {
    slabs: platform.slabs.map((slab) => ({ ...slab, edge: platform.across + OVERHANG_M })),
    guides: platform.guides,
  },
  ...islands.map((island) => ({ slabs: islandSlabs(island, OVERHANG_M), guides: island.guides })),
];

const known = new WeakMap<object, RaisedPlatform[]>();

/** Worked out once for each content */
function platformsOf(place: StationContent): RaisedPlatform[] {
  const platforms = known.get(place) ?? raisedPlatforms(place);
  known.set(place, platforms);
  return platforms;
}

export const allSlabs = (place: StationContent): PlatformSlab[] =>
  platformsOf(place).flatMap(({ slabs }) => slabs);

/** Height to stand on: the raised platform or else the ground */
export function platformTop(
  site: StationSite,
  { place }: Pick<StationLook, 'place'>,
  [along, across]: readonly [number, number],
): number {
  for (const slab of allSlabs(place)) {
    const height = slabHeight(slab, along, across);
    if (height !== null) return height;
  }
  return site.groundAt(...site.grid.spot(along, across));
}

/** Face with a part of the picture, corners from the bottom left, counter-clockwise */
export function pictureFace(
  site: StationSite,
  material: StationLook['materials']['plain'],
  [first, second, third, fourth]: readonly [Position, Position, Position, Position],
  [left, bottom, right, top]: PicturePart,
): void {
  site.triangle(material, [first, second, third], [left, bottom, right, bottom, right, top]);
  site.triangle(material, [first, third, fourth], [left, bottom, right, top, left, top]);
}

function drawTop(site: StationSite, look: StationLook, slab: PlatformSlab, piece: SlabPiece): void {
  const { foot, level, edge, isInside } = slab;
  const { from, to, top } = piece;
  const { platformGround } = look.materials;
  const at = (along: number, across: number, y: number): Position => site.grid.position(along, across, y);
  const [left, right] = [from / GROUND_REPEAT_M, to / GROUND_REPEAT_M];
  const width = Math.abs(edge - level);
  const [bottom, upper] = isInside ? asphaltShares(width) : [0, groundShare(width)];
  pictureFace(
    site,
    platformGround,
    [at(from, edge, top[0]), at(to, edge, top[1]), at(to, level, top[1]), at(from, level, top[0])],
    [left, bottom, right, upper],
  );
  if (foot === level) return;
  const [low, high] = asphaltShares(level - foot);
  const [startLow, endLow] = piece.foot;
  pictureFace(
    site,
    platformGround,
    [at(from, level, top[0]), at(to, level, top[1]), at(to, foot, endLow), at(from, foot, startLow)],
    [left, low, right, high],
  );
}

/** Long box that follows a piece: across the tracks, heights of its upper side at both ends, height and depth */
function drawBar(
  site: StationSite,
  { from, to }: SlabPiece,
  [across, [start, end]]: readonly [number, readonly [number, number]],
  [height, depth, color]: readonly [number, number, number],
): void {
  const [x, z] = site.grid.spot((from + to) / 2, across);
  const length = Math.hypot(to - from, end - start);
  const tilt = Math.atan2(end - start, to - from);
  const y = (start + end) / 2 - height / 2;
  site.part('stBox', [x, y, z], [length, height, depth], [site.grid.turn, tilt], color);
}

const lower = ([start, end]: readonly [number, number], by: number): readonly [number, number] => [
  start - by,
  end - by,
];

/** Edge, wall below it and the back of a platform without a slope */
function drawSides(site: StationSite, { foot, level, edge }: PlatformSlab, piece: SlabPiece): void {
  const inwards = Math.sign(level - edge);
  const { top } = piece;
  const wall = edge + inwards * (OVERHANG_M + 0.1);
  drawBar(site, piece, [edge + inwards * 0.2, lower(top, 0.004)], [SLAB_THICK_M, 0.4, CONCRETE]);
  drawBar(site, piece, [wall, lower(top, SLAB_THICK_M)], [SIDE_M - SLAB_THICK_M, 0.2, WALL]);
  if (foot === level)
    drawBar(site, piece, [level - inwards * 0.05, lower(top, 0.004)], [SIDE_M, 0.1, CONCRETE]);
  // A low kerb where the slope begins, it hides the joint to the ground
  else drawBar(site, piece, [foot, lower(piece.foot, 0.004)], [0.2, 0.12, CONCRETE]);
}

/** Closes the platform at both ends */
function drawEnds(site: StationSite, { foot, edge, profile }: PlatformSlab): void {
  for (const end of [profile[0], profile.at(-1)]) {
    if (!end) continue;
    const [along, low, top] = end;
    const [x, z] = site.grid.spot(along, (foot + edge) / 2);
    if (!site.isMine(x, z)) continue;
    const y = Math.min(low, top) - 0.01;
    const width = Math.abs(edge - foot) - 0.2;
    site.part('stBox', [x, y - 0.35, z], [0.1, 0.7, width], site.grid.turn, CONCRETE);
  }
}

/** White ribs across the platform from a way out to the ribs along the edge, with a field of knobs where they meet */
function drawGuide(site: StationSite, look: StationLook, slab: PlatformSlab, along: number): void {
  const { foot, level, edge, isInside } = slab;
  const inwards = Math.sign(level - edge);
  const near = edge + inwards * GUIDE.ribsFromEdge;
  const far = isInside ? edge : near + inwards * GUIDE.ribsWidth;
  const at = (offset: number, across: number): Position =>
    site.grid.position(along + offset, across, (slabHeight(slab, along + offset, across) ?? 0) + PAINT_M);
  const half = GUIDE.width / 2;
  const { platformGround } = look.materials;
  if (!isInside)
    pictureFace(
      site,
      platformGround,
      [at(-half, near), at(half, near), at(half, far), at(-half, far)],
      KNOBS,
    );
  const [low, high] = RIBS;
  for (const [start, end] of [
    [foot, level],
    [level, far],
  ] as const) {
    const length = Math.abs(end - start) / GROUND_REPEAT_M;
    if (!length) continue;
    const corners = [at(-half, end), at(-half, start), at(half, start), at(half, end)] as const;
    pictureFace(site, platformGround, corners, [0.01, low, 0.01 + length, high]);
  }
}

function drawSlab(site: StationSite, look: StationLook, slab: PlatformSlab): void {
  for (const piece of slabPieces(slab, PIECE_M)) {
    if (!site.isMine(...site.grid.spot((piece.from + piece.to) / 2, slab.level))) continue;
    drawTop(site, look, slab, piece);
    if (!slab.isInside) drawSides(site, slab, piece);
  }
  drawEnds(site, slab);
}

/** Draws the raised platforms */
export function drawSlabs(site: StationSite, look: StationLook): void {
  for (const { slabs, guides } of platformsOf(look.place))
    for (const slab of slabs) {
      drawSlab(site, look, slab);
      for (const along of guides)
        if (slabHeight(slab, along, slab.level) !== null && site.isMine(...site.grid.spot(along, slab.level)))
          drawGuide(site, look, slab, along);
    }
}
