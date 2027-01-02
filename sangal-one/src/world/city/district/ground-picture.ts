// The ground of a tile is one painted picture: areas, yards, streets and tracks. Units are metres from its middle
import { CanvasTexture, SRGBColorSpace } from 'three';
import {
  KINDS_WITH_CENTRE_LINE,
  KINDS_WITH_SIDEWALK,
  ROAD_LOOKS,
  roadKindOf,
  UNKNOWN_ROAD,
} from '../../../domain/city/road-kinds';
import { roundCorners } from '../../../domain/city/smooth-line';
import type { CityTile, FlatLine, TileRoad } from '../../../domain/city/tile';
import { releaseCanvas, releaseCanvasAfterUpload } from '../../rendering/canvas-memory';
import type { Context } from '../../rendering/canvas-texture';

/** Kinds of areas. Places may add their own ones. */
export const GROUND_COLORS: Record<string, string> = {
  paved: '#8b8880',
  gravel: '#8d857a',
  grass: '#39701a',
  garden: '#477a22',
  sand: '#c6b48a',
  wood: '#466227',
  track: '#a85a44',
  pitch: '#6f9c45',
  water: '#5f8fa6',
};
/** Land without any other kind of area */
export const MEADOW_COLOR = '#426d1e';
const YARD = { width: 3.2, color: '#a19b8e' };
const STREAM_COLOR = '#6694a8';
const SIDEWALK = { extra: 3.6, color: '#a7a196' };
const CURB = { extra: 0.35, color: '#c9c4ba' };
const CENTRE_LINE = { width: 0.16, color: '#e9e6dc', dash: [3, 4] };
const SLEEPERS_DASH = [0.28, 0.45];

/** Phase 0 paints below the streets, phase 1 on top of everything */
export type PaintHook<Tile> = (tile: Tile, context: Context, phase: 0 | 1) => void;
/** Leaves out the parts of bridges that do not lie on the ground */
export interface GroundWays {
  roadsOf: (tile: CityTile) => readonly TileRoad[];
  railsOf: (tile: CityTile) => readonly FlatLine[];
}

function tracePath(context: Context, line: FlatLine): void {
  for (let i = 0; i < line.length; i += 2) context.lineTo((line[i] ?? 0) / 100, (line[i + 1] ?? 0) / 100);
}

function strokeLine(context: Context, line: FlatLine, width: number, color: string): void {
  context.lineWidth = width;
  context.strokeStyle = color;
  context.beginPath();
  tracePath(context, line);
  context.stroke();
}

function paintAreas(context: Context, { areas }: CityTile): void {
  for (const [kind, rings] of areas) {
    // A kind without colour keeps that of the area before
    context.fillStyle = GROUND_COLORS[kind] ?? context.fillStyle;
    context.beginPath();
    for (const ring of rings) {
      tracePath(context, ring);
      context.closePath();
    }
    context.fill('evenodd');
    if (kind !== 'pitch') continue;
    context.strokeStyle = '#ffffffaa';
    context.lineWidth = 0.25;
    context.stroke();
  }
}

function paintYards(context: Context, { houses }: CityTile): void {
  context.strokeStyle = YARD.color;
  context.lineWidth = YARD.width;
  for (const house of houses)
    for (const outline of house.f) {
      context.beginPath();
      tracePath(context, outline);
      context.closePath();
      context.stroke();
    }
}

/** The same rounded corners as the streets nearby, so that nothing peeks out under them. */
function rounded(line: FlatLine): FlatLine {
  const points = Array.from({ length: line.length / 2 }, (_, i) => ({
    x: (line[i * 2] ?? 0) / 100,
    z: (line[i * 2 + 1] ?? 0) / 100,
  }));
  return roundCorners(points).flatMap(({ x, z }) => [x * 100, z * 100]);
}

function paintRoads(context: Context, allRoads: readonly TileRoad[]): void {
  const order = Object.keys(ROAD_LOOKS);
  const kindOf = ([, kind]: TileRoad) => roadKindOf(kind);
  const lookOf = (road: TileRoad) => ROAD_LOOKS[kindOf(road)] ?? UNKNOWN_ROAD;
  const roads = allRoads
    .map(([name, kind, isBridge, isOneWay, line]): TileRoad => [
      name,
      kind,
      isBridge,
      isOneWay,
      rounded(line),
    ])
    .sort((first, second) => order.indexOf(kindOf(second)) - order.indexOf(kindOf(first)));
  for (const { extra, color } of [SIDEWALK, CURB])
    for (const road of roads)
      if (KINDS_WITH_SIDEWALK.has(kindOf(road))) strokeLine(context, road[4], lookOf(road)[0] + extra, color);
  for (const road of roads) strokeLine(context, road[4], ...lookOf(road));
  context.setLineDash(CENTRE_LINE.dash);
  context.lineCap = 'butt';
  for (const road of roads)
    if (KINDS_WITH_CENTRE_LINE.has(kindOf(road)) && !road[3])
      strokeLine(context, road[4], CENTRE_LINE.width, CENTRE_LINE.color);
  context.setLineDash([]);
}

function paintRails(context: Context, rails: readonly FlatLine[]): void {
  for (const line of rails) {
    strokeLine(context, line, 3.4, '#857b6f');
    context.setLineDash(SLEEPERS_DASH);
    strokeLine(context, line, 2.4, '#5e5348');
    context.setLineDash([]);
    strokeLine(context, line, 1.55, '#b9b4ac');
    strokeLine(context, line, 1.33, '#7b7166');
  }
}

/** Paints the ground of a tile. `size` is the width of the picture in pixels. */
/** Width of the picture in which the squares are searched that lie over the streets */
const COVER_PX = 512;
const HALF_OPAQUE = 128;

/** Where a place paints its own ground over the streets, for example a square. The coordinates are metres. */
export function readCover<Tile extends CityTile>(
  tile: Tile,
  tileWidth: number,
  hooks: readonly PaintHook<Tile>[],
): (x: number, z: number) => boolean {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = COVER_PX;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The browser does not offer a canvas to paint on');
  const scale = COVER_PX / tileWidth;
  context.setTransform(scale, 0, 0, scale, COVER_PX / 2, COVER_PX / 2);
  context.lineJoin = context.lineCap = 'round';
  for (const paint of hooks) paint(tile, context, 1);
  const { data } = context.getImageData(0, 0, COVER_PX, COVER_PX);
  releaseCanvas(canvas);
  return (x, z) => {
    const column = Math.floor((x - tile.cx) * scale + COVER_PX / 2);
    const row = Math.floor((z - tile.cz) * scale + COVER_PX / 2);
    const isInside = column >= 0 && row >= 0 && column < COVER_PX && row < COVER_PX;
    return isInside && (data[(row * COVER_PX + column) * 4 + 3] ?? 0) > HALF_OPAQUE;
  };
}

export function paintGroundPicture<Tile extends CityTile>(
  tile: Tile,
  size: number,
  tileWidth: number,
  ways: GroundWays,
  hooks: readonly PaintHook<Tile>[],
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser does not offer a canvas to paint on');
  const scale = size / tileWidth;
  context.fillStyle = MEADOW_COLOR;
  context.fillRect(0, 0, size, size);
  context.setTransform(scale, 0, 0, scale, size / 2, size / 2);
  context.lineJoin = context.lineCap = 'round';
  paintAreas(context, tile);
  for (const paint of hooks) paint(tile, context, 0);
  paintYards(context, tile);
  for (const [width, line] of tile.streams) strokeLine(context, line, width, STREAM_COLOR);
  paintRoads(context, ways.roadsOf(tile));
  paintRails(context, ways.railsOf(tile));
  for (const paint of hooks) paint(tile, context, 1);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return releaseCanvasAfterUpload(texture);
}
