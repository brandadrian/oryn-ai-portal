import type { Material } from 'three';
import type { Size } from '../../../building-kit/shape-builder';
import type { Span, WallFrame, WallPlace } from '../../../building-kit/wall-frame';
import { findStreetWall, frameOn, type OldTownSite } from '../old-town-site';

// The same floors as the facades of the building kit
const SHOP_FLOOR = { max: 4.3, share: 0.4 };
const HOME_FLOOR = { max: 3.5, share: 0.36 };
const FLOOR_M = 3.15;
const BELOW_ROOF_M = 0.35;
const BEFORE_WALL_M = 0.04;

/** A street wall of a house with the floors of its facade: along, up and out of the wall in metres */
export class HouseWall {
  readonly frame: WallFrame;
  readonly length: number;
  readonly height: number;
  readonly groundFloor: number;
  readonly floorHeight: number;
  readonly floors: number;

  constructor(site: OldTownSite, id: string, x: number, z: number) {
    const [wall] = findStreetWall(site, id, x, z);
    const house = site.houses.get(id);
    this.frame = frameOn(site.batch, wall, wall[10] ? 0 : BEFORE_WALL_M);
    this.length = this.frame.length;
    this.height = this.frame.height;
    const { max, share } = house?.hasShop !== false ? SHOP_FLOOR : HOME_FLOOR;
    this.groundFloor = Math.min(max, this.height * share);
    this.floors = house?.floors ?? Math.max(1, Math.round((this.height - this.groundFloor) / FLOOR_M));
    this.floorHeight = (this.height - this.groundFloor - BELOW_ROOF_M) / this.floors;
  }

  add(kind: string, place: WallPlace, size: Size, color?: number, tilt?: number): void {
    this.frame.part(kind, place, size, color, tilt);
  }

  /** Picture on the wall from `bottom` up to `bottom + height` */
  picture(material: Material, along: Span, bottom: number, height: number, out: number): void {
    this.frame.face(material, along, [bottom, bottom + height], out);
  }
}
