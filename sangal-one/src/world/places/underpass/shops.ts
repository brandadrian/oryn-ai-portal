import type { UnderpassContent } from '../../../content/schemas/underpasses';
import { heightOn } from '../../../domain/levels/level-map';
import { toPoint } from '../../../domain/underpass/layout';
import { distanceBetween, LineFrame } from '../../../shared/geometry';
import { WHOLE_PICTURE } from '../../building-kit/face-batch';
import { followingFace, frontFace, sideFace, type Range } from '../../building-kit/line-faces';
import { frontArea, POSTER_WALL } from './shop-pictures';
import type { Site } from './site';

/** Parts of the picture of a front, from the top */
const SIGN_AREA: Range = [0, 0.178];
const WINDOW_AREA: Range = [0.18, 1];
const FRAME_COLOR = 0x3a4043;
const FRAME_SIDE_COLOR = 0x2b3033;
const SIGN_DEPTH: Range = [0.02, 0.3];

interface ShopPlace {
  /** The room lies to the right of it */
  frame: LineFrame;
  length: number;
}

interface Bar {
  /** Middle of the bar along the front */
  along: number;
  width: number;
  /** Height above the floor */
  height: Range;
  depth: number;
  color: number;
}

export function drawShops(site: Site): void {
  for (const shop of site.content.shops) {
    const place = placeShop(site, shop);
    if (shop.front === POSTER_WALL) drawPosters(site, place);
    else drawShop(site, place, shop.front);
  }
}

/** Turns the front so that it faces the room. */
function placeShop({ layout }: Site, { from, to }: UnderpassContent['shops'][number]): ShopPlace {
  const [start, end] = [toPoint(from), toPoint(to)];
  const length = distanceBetween(start, end);
  const reversed = LineFrame.between(end, start);
  const { x, z } = reversed.pointAt(length / 2, 0.4);
  const isRoomOnRight = layout.rooms.some((room) => heightOn(room, x, z) !== null);
  return { frame: isRoomOnRight ? reversed : LineFrame.between(start, end), length };
}

function drawPicture(site: Site, { frame }: ShopPlace, name: string, view: PictureView): void {
  const { content, faces, materials, shopFronts } = site;
  const picture = frontArea(shopFronts, name, view.area[0], view.area[1]);
  if (!picture) return;
  const [bottom, top] = [content.floor + view.height[0], content.floor + view.height[1]];
  const corners = sideFace(frame, view.along, view.across, [bottom, bottom], [top, top]);
  faces.add(materials.shops, corners, undefined, picture);
}

interface PictureView {
  along: Range;
  across: number;
  /** Above the floor */
  height: Range;
  area: Range;
}

function drawPosters(site: Site, place: ShopPlace): void {
  const width = Math.min(place.length, 4.2);
  const start = (place.length - width) / 2;
  drawPicture(site, place, POSTER_WALL, {
    along: [start, start + width],
    across: 0.05,
    height: [0.45, 2.15],
    area: [0, 1],
  });
}

function drawShop(site: Site, place: ShopPlace, name: string): void {
  const { height } = site.content;
  const along: Range = [0, place.length];
  drawPicture(site, place, name, { along, across: 0.04, height: [0.1, height - 0.5], area: WINDOW_AREA });
  drawPicture(site, place, name, {
    along,
    across: 0.3,
    height: [height - 0.52, height - 0.1],
    area: SIGN_AREA,
  });
  drawSignCase(site, place);
  drawWindowFrame(site, place);
  drawLightOnFloor(site, place);
}

/** The sign stands out from the wall, its underside lights the window. */
function drawSignCase({ content, shapes }: Site, { frame, length }: ShopPlace): void {
  const bottom = content.floor + (content.height - 0.52);
  const top = content.floor + (content.height - 0.1);
  shapes.plain(0xfff3d8, ...followingFace(frame, [0, length], SIGN_DEPTH, [bottom, bottom]));
  shapes.plain(0xffffff, ...followingFace(frame, [0, length], SIGN_DEPTH, [top, top]));
  for (const along of [0, length])
    shapes.plain(FRAME_COLOR, ...frontFace(frame, along, SIGN_DEPTH, [bottom, top]));
}

function drawWindowFrame(site: Site, { frame, length }: ShopPlace): void {
  const drawBar = ({ along, width, height, depth, color }: Bar) => {
    const heights: Range = [site.content.floor + height[0], site.content.floor + height[1]];
    const [start, end] = [along - width / 2, along + width / 2];
    for (const edge of [start, end])
      site.shapes.plain(FRAME_SIDE_COLOR, ...frontFace(frame, edge, [0.02, depth], heights));
    const [bottom, top] = heights;
    site.shapes.plain(color, ...sideFace(frame, [start, end], depth, [bottom, bottom], [top, top]));
  };
  drawBar({ along: length / 2, width: length, height: [0, 0.12], depth: 0.12, color: FRAME_COLOR });
  const count = Math.max(2, Math.round(length / 1.25));
  for (let i = 0; i <= count; i++)
    drawBar({
      along: Math.max(0.04, Math.min(length - 0.04, (i * length) / count)),
      width: i % count ? 0.05 : 0.09,
      height: [0.1, site.content.height - 0.5],
      depth: 0.11,
      color: 0x4b5255,
    });
  // Two handles on the door in the middle
  const door = (Math.floor(count / 2) * length) / count;
  for (const side of [-0.12, 0.12])
    drawBar({ along: door + side, width: 0.03, height: [0.85, 1.35], depth: 0.17, color: 0xc9ced0 });
}

function drawLightOnFloor({ content, faces, materials }: Site, { frame, length }: ShopPlace): void {
  const height = content.floor + 0.016;
  const corners = followingFace(frame, [0, length], [0.1, 2.2], [height, height]);
  faces.add(materials.soft, corners, 0xffe3ae, WHOLE_PICTURE);
}
