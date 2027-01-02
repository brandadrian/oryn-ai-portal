// Raised platform: edge of concrete that juts out over a dark wall, white ribs for the blind, asphalt, a gentle slope
import type { Position } from '../../../shared/geometry';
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

type Platform = StationContent['platforms'][number];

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

/** The raised parts of a platform with their edge */
export const slabsOf = ({ slabs, across }: Platform): PlatformSlab[] =>
  (slabs ?? []).map((slab) => ({ ...slab, edge: across + OVERHANG_M }));

/** Height to stand on: the raised platform or else the ground */
export function platformTop(
  site: StationSite,
  { place }: Pick<StationLook, 'place'>,
  [along, across]: readonly [number, number],
): number {
  for (const platform of place.platforms)
    for (const slab of slabsOf(platform)) {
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
  const { foot, level, edge } = slab;
  const { from, to, top } = piece;
  const { platformGround } = look.materials;
  const at = (along: number, across: number, y: number): Position => site.grid.position(along, across, y);
  const [left, right] = [from / GROUND_REPEAT_M, to / GROUND_REPEAT_M];
  pictureFace(
    site,
    platformGround,
    [at(from, edge, top[0]), at(to, edge, top[1]), at(to, level, top[1]), at(from, level, top[0])],
    [left, 0, right, groundShare(edge - level)],
  );
  if (foot === level) return;
  const [low, high] = asphaltShares(level - foot);
  pictureFace(
    site,
    platformGround,
    [
      at(from, level, top[0]),
      at(to, level, top[1]),
      at(to, foot, piece.foot[1]),
      at(from, foot, piece.foot[0]),
    ],
    [left, low, right, high],
  );
}

/** Edge, wall below it and the back of a platform without a slope */
function drawSides(site: StationSite, { foot, level, edge }: PlatformSlab, piece: SlabPiece): void {
  const { from, to, top } = piece;
  const [x, z] = site.grid.spot((from + to) / 2, edge);
  const tilt = Math.atan2(top[1] - top[0], to - from);
  const length = Math.hypot(to - from, top[1] - top[0]);
  const side = (across: number, below: number, size: readonly [number, number], color: number): void => {
    const [atX, atZ] = site.grid.spot((from + to) / 2, across);
    const y = (top[0] + top[1]) / 2 - below - size[0] / 2;
    site.part('stBox', [atX, y, atZ], [length, size[0], size[1]], [site.grid.turn, tilt], color);
  };
  if (!site.isMine(x, z)) return;
  side(edge - 0.2, 0.004, [SLAB_THICK_M, 0.4], CONCRETE);
  side(edge - OVERHANG_M - 0.1, SLAB_THICK_M, [SIDE_M - SLAB_THICK_M, 0.2], WALL);
  if (foot === level) side(level + 0.05, 0.004, [SIDE_M, 0.1], CONCRETE);
  else {
    // A low kerb where the slope begins, it hides the joint to the ground
    const [footX, footZ] = site.grid.spot((from + to) / 2, foot);
    const turn = Math.atan2(piece.foot[1] - piece.foot[0], to - from);
    site.part(
      'stBox',
      [footX, (piece.foot[0] + piece.foot[1]) / 2 - 0.104, footZ],
      [length, 0.2, 0.12],
      [site.grid.turn, turn],
      CONCRETE,
    );
  }
}

/** Closes the platform at both ends */
function drawEnds(site: StationSite, { foot, edge, profile }: PlatformSlab): void {
  for (const end of [profile[0], profile.at(-1)]) {
    if (!end) continue;
    const [along, low, top] = end;
    const [x, z] = site.grid.spot(along, (foot + edge) / 2);
    if (!site.isMine(x, z)) continue;
    const y = Math.min(low, top) - 0.01;
    site.part('stBox', [x, y - 0.3, z], [0.1, 0.6, edge - foot - 0.2], site.grid.turn, CONCRETE);
  }
}

/** White ribs across the platform from a way out to the ribs along the edge, with a field of knobs where they meet */
function drawGuide(site: StationSite, look: StationLook, slab: PlatformSlab, along: number): void {
  const { foot, level, edge } = slab;
  const near = edge - GUIDE.ribsFromEdge;
  const far = near - GUIDE.ribsWidth;
  const at = (offset: number, across: number): Position =>
    site.grid.position(along + offset, across, (slabHeight(slab, along + offset, across) ?? 0) + PAINT_M);
  const half = GUIDE.width / 2;
  const { platformGround } = look.materials;
  pictureFace(site, platformGround, [at(-half, near), at(half, near), at(half, far), at(-half, far)], KNOBS);
  const [low, high] = RIBS;
  for (const [start, end] of [
    [foot + 0.05, level],
    [level, far],
  ] as const) {
    const length = (end - start) / GROUND_REPEAT_M;
    pictureFace(
      site,
      platformGround,
      [at(-half, end), at(-half, start), at(half, start), at(half, end)],
      [0.01, low, 0.01 + length, high],
    );
  }
}

/** Draws the raised platforms */
export function drawSlabs(site: StationSite, look: StationLook): void {
  for (const platform of look.place.platforms)
    for (const slab of slabsOf(platform)) {
      for (const piece of slabPieces(slab, PIECE_M)) {
        const [x, z] = site.grid.spot((piece.from + piece.to) / 2, slab.level);
        if (site.isMine(x, z)) drawTop(site, look, slab, piece);
        drawSides(site, slab, piece);
      }
      drawEnds(site, slab);
      for (const along of platform.guides ?? []) {
        const [x, z] = site.grid.spot(along, slab.level);
        const isOnSlab = slabHeight(slab, along, slab.level) !== null && slab.foot < slab.level;
        if (isOnSlab && site.isMine(x, z)) drawGuide(site, look, slab, along);
      }
    }
}
