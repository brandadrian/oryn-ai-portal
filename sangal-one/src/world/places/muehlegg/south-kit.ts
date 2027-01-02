/* eslint-disable max-params -- the valley station draws with one number after the other */
import type { Material, MeshStandardMaterial, Texture } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { DistrictTile } from '../place-kit/district-tile';
import { drawBeam, HandPlace } from '../south/hand-place';
import { drawMeasuredShape } from '../south/measured-shape';
import type { South } from '../south/south';
import { addSolid } from '../south/south-tile';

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

/** What the valley station uses from the places in the south */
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

function createSouthPlace(hand: HandPlace): SouthPlace {
  return {
    r: hand.turn,
    W: (along, y, deep) => hand.at(along, y, deep),
    box: (along, y, deep, width, height, depth, color, tilt) => {
      hand.box([along, y, deep], [width, height, depth], color, tilt);
    },
    kit: (kind, along, y, deep, width, height, color) => {
      hand.part(kind, [along, y, deep], [width, height, 1], color);
    },
    beam: (from, to, height, depth, color) => {
      hand.beam(from, to, [height, depth], color);
    },
    quad: (material, first, second, third, fourth, ku, kv) => {
      hand.quad(material, [first, second, third, fourth], ku, kv);
    },
    tri: (material, first, second, third, uvs) => {
      hand.triangle(material, [first, second, third], uvs);
    },
    wall: (material, u0, y0, u1, y1, deep, metres) => {
      hand.wall(material, [u0, u1], [y0, y1], deep, metres);
    },
    side: (material, along, y0, y1, w0, w1, metres) => {
      hand.side(material, along, [y0, y1], [w0, w1], metres);
    },
    solid: (tile, u0, u1, w0, w1) => {
      hand.solid(tile, [u0, u1], [w0, w1]);
    },
  };
}

/** The helpers draw into the batch that is being filled when they are called. */
export function createSouthKit(south: South, currentBatch: () => CityBatch): SouthKit {
  const { labels, boards, flatTiles } = south;
  return {
    place: (x, z, turn) => createSouthPlace(new HandPlace(currentBatch(), x, z, turn)),
    beam: (from, to, height, depth, color) => {
      drawBeam(currentBatch(), from, to, [height, depth], color);
    },
    solid: addSolid,
    measuredShape: (tile, id, pick, metres) => {
      drawMeasuredShape(currentBatch(), tile, { id, pick, metres });
    },
    label: (text, background, color, look) => labels.get(text, background, color, look),
    clearLabel: (text, color, look) => labels.getClear(text, color, look),
    boards,
    flatTiles,
  };
}
