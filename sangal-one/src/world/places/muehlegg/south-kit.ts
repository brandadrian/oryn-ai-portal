/* eslint-disable max-params -- the signatures of the helpers of the former script */
import type { Material, MeshStandardMaterial, Texture } from 'three';
import type { Position } from '../../../shared/geometry';
import type { DistrictTile } from '../place-kit/district-tile';

type Uv4 = readonly number[];

/** A place with its own direction: u to the right, w to the front, y is always the absolute height */
export interface SouthPlace {
  r: number;
  W: (u: number, y: number, w: number) => Position;
  box: (
    u: number,
    y: number,
    w: number,
    lu: number,
    h: number,
    lw: number,
    color: number,
    tilt?: number,
  ) => void;
  kit: (kind: string, u: number, y: number, w: number, a: number, b: number, color?: number) => void;
  beam: (from: Position, to: Position, h: number, d: number, color: number) => void;
  quad: (
    material: Material,
    a: Position,
    b: Position,
    c: Position,
    d: Position,
    ku?: number,
    kv?: number,
  ) => void;
  tri: (material: Material, a: Position, b: Position, c: Position, uvs: Uv4) => void;
  /** Wall from (u0, y0) to (u1, y1) at depth w, `k` metres per picture */
  wall: (material: Material, u0: number, y0: number, u1: number, y1: number, w: number, k?: number) => void;
  /** Side wall across, at u from w0 to w1 */
  side: (material: Material, u: number, y0: number, y1: number, w0: number, w1: number, k?: number) => void;
  solid: (tile: DistrictTile, u0: number, u1: number, w0: number, w1: number) => void;
}

export interface SignLook {
  h?: number;
  size?: number;
  style?: string;
  border?: string;
  font?: string;
}

/** Helpers of the places in the south, handed in by the former script until that is converted */
export interface SouthKit {
  place: (x: number, z: number, turn: number) => SouthPlace;
  beam: (from: Position, to: Position, h: number, d: number, color: number) => void;
  solid: (tile: DistrictTile, outline: readonly (readonly [number, number])[]) => void;
  /** Draws the measured faces of a house, `pick` chooses the material of each */
  measuredShape: (
    tile: DistrictTile,
    id: string,
    pick: (points: Position[], normal: Position, isRoof: boolean) => Material | null,
    pictureM?: number,
  ) => void;
  label: (text: string, background: string, color: string, look?: SignLook) => MeshStandardMaterial;
  clearLabel: (text: string, color: string, look?: SignLook) => MeshStandardMaterial;
  /** Pictures shared with the places in the south, painted by then */
  boards: Texture;
  flatTiles: Texture;
}
