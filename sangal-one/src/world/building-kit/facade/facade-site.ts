import type { Opening } from '../../../domain/city/front-openings';
import type { Point } from '../../../shared/geometry';
import type { Random } from '../../../shared/random';
import type { BuildingKit, ShopSign } from '../building-kit';
import type { CityBatch } from '../city-batch';
import type { HouseStyle } from '../house-style';
import { createWallRandom } from './wall-random';
import { WallFrame, type Span } from '../wall-frame';
import type { Material } from 'three';

/** One side of a house as it was measured */
export interface FacadeWall {
  from: Point;
  to: Point;
  base: number;
  eave: number;
  /** Height of the ridge above this wall */
  ridge: number;
  isAtStreet?: boolean | undefined;
  /** Stands on a lower part of the house, so it has no ground floor */
  isRaised?: boolean | undefined;
  /** The wall itself is already drawn, only its parts are missing */
  isBare?: boolean | undefined;
  /** The side with oriel, signs and lantern */
  isMain?: boolean | undefined;
  hasTiles?: boolean | undefined;
  /** For one of the narrow pieces of a round corner: height of the whole corner and whether it gets windows */
  corner?: { eave: number; hasWindow: boolean } | undefined;
  /** Key of a known shop */
  shopKey?: string | undefined;
  mayHaveShop?: boolean | undefined;
}

/** A wall with everything that is calculated once for all its parts */
export interface FacadeSite {
  kit: BuildingKit;
  wall: FacadeWall;
  style: HouseStyle;
  frame: WallFrame;
  /** Height of the wall. For a piece of a corner that of the whole corner */
  height: number;
  /** Height of the ground floor */
  ground: number;
  floors: number;
  floorHeight: number;
  /** Middle of the windows of one floor above the foot */
  windowUp: (floor: number) => number;
  windowHeight: number;
  sign: ShopSign | undefined;
  hasShop: boolean;
  /** Own numbers of this wall for stains, light and flowers */
  random: Random;
  /** Windows in the wall drawn so far */
  openings: Opening[];
}

/** In front of a measured wall, so that parts do not disappear in it */
const BARE_LIFT_M = 0.04;
const FLOOR_M = 3.15;
const BELOW_ROOF_M = 0.35;
const SHOP_GROUND = { max: 4.3, share: 0.4 };
const HOME_GROUND = { max: 3.5, share: 0.36 };
const SIGN_GROUND = { max: 4.6, share: 0.42 };
const RAISED_GROUND_M = 0.2;
/** Narrower walls are pieces of a round corner */
export const CORNER_PIECE_M = 1.5;

export function createSite(
  kit: BuildingKit,
  batch: CityBatch,
  wall: FacadeWall,
  style: HouseStyle,
): FacadeSite {
  const frame = new WallFrame(batch, wall, wall.isBare ? BARE_LIFT_M : 0);
  const isCorner = frame.length < CORNER_PIECE_M;
  const height = isCorner && wall.corner ? wall.corner.eave - wall.base : frame.height;
  const sign = isCorner ? undefined : kit.shops.signs[wall.shopKey ?? ''];
  const hasShop = isCorner ? hasCornerShop(wall, style) : hasShopFront(frame.length, wall, style, sign);
  const ground = groundHeight(height, hasShop, sign, !isCorner && wall.isRaised);
  const floors = style.floors ?? Math.max(1, Math.round((height - ground) / FLOOR_M));
  const floorHeight = (height - ground - BELOW_ROOF_M) / floors;
  return {
    kit,
    wall,
    style,
    frame,
    height,
    ground,
    floors,
    floorHeight,
    windowUp: (floor) => ground + 0.15 + floorHeight * (floor + 0.5),
    windowHeight: Math.min(style.windowHeight, floorHeight * 0.66),
    sign,
    hasShop,
    random: createWallRandom(wall),
    openings: [],
  };
}

const hasCornerShop = ({ mayHaveShop = true, isAtStreet = false }: FacadeWall, style: HouseStyle) =>
  mayHaveShop && isAtStreet && style.hasShop;

function hasShopFront(
  length: number,
  wall: FacadeWall,
  style: HouseStyle,
  sign: ShopSign | undefined,
): boolean {
  if (wall.isRaised || wall.mayHaveShop === false) return false;
  if (sign) return true;
  return Boolean(wall.isAtStreet) && style.hasShop && length > (style.isOwn ? 2.6 : 4.2);
}

function groundHeight(height: number, hasShop: boolean, sign?: ShopSign, isRaised = false): number {
  const { max, share } = sign ? SIGN_GROUND : hasShop ? SHOP_GROUND : HOME_GROUND;
  if (isRaised && !sign) return RAISED_GROUND_M;
  return Math.min(max, height * share);
}

/** Walls of bare houses are only drawn where the material differs from the measured wall. */
export function drawWall(site: FacadeSite, material: Material, [bottom, top]: Span): void {
  const { frame, kit, style, wall } = site;
  if (wall.isBare && material !== kit.materials.stoneWall && material !== style.base) return;
  const half = frame.length / 2;
  frame.face(material, [-half, half], [bottom, top], 0, [(half - -half) / 3, (top - bottom) / 3]);
}
