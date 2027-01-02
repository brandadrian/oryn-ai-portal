import { ShapeUtils, Vector2 } from 'three';
import { toPoint, type UnderpassRoom } from '../../../domain/underpass/layout';
import { distanceBetween, LineFrame, type Point, type Position } from '../../../shared/geometry';
import { pictureArea, type UvCorners } from '../../building-kit/face-batch';
import { followingFace, sideFace } from '../../building-kit/line-faces';
import { PICTURE_M, ROOF_COLOR, type Site } from './site';
import { drawWall } from './walls';

/** Direction of the hall, the slabs of the floor follow it */
const SLABS_COS = 0.77;
const SLABS_SIN = 0.64;
const ROOF_PICTURE_SCALE = 1.3;
/** Two slightly different tones, so that corners can be seen */
const WALL_COLORS = [0xefece6, 0xffffff] as const;

type Triangle = readonly [Point, Point, Point];

export function drawRoom(site: Site, room: UnderpassRoom): void {
  const roofHeight = room.height + site.content.height;
  for (const triangle of triangulate(room.outline)) drawFloorAndRoof(site, triangle, room.height, roofHeight);
  room.outline.forEach((from, index) => {
    const to = room.outline[(index + 1) % room.outline.length] ?? from;
    drawWall(site, {
      from,
      to,
      floor: room,
      bottom: () => room.height,
      top: () => roofHeight,
      color: index % 2 ? WALL_COLORS[1] : WALL_COLORS[0],
    });
  });
}

function triangulate(outline: readonly Point[]): Triangle[] {
  const contour = outline.map(({ x, z }) => new Vector2(x, z));
  return ShapeUtils.triangulateShape(contour, []).flatMap((corners) => {
    const [first, second, third] = corners.map((index) => outline[index]);
    return first && second && third ? [[first, second, third] as const] : [];
  });
}

function drawFloorAndRoof(
  { faces, materials }: Site,
  [first, second, third]: Triangle,
  floorHeight: number,
  roofHeight: number,
): void {
  const pictureAt =
    (scale: number) =>
    ({ x, z }: Point) =>
      [
        ((x * SLABS_COS - z * SLABS_SIN) / PICTURE_M) * scale,
        ((x * SLABS_SIN + z * SLABS_COS) / PICTURE_M) * scale,
      ] as const;
  const cornersAt = (y: number) => {
    const at = ({ x, z }: Point): Position => [x, y, z];
    return [at(first), at(second), at(third), at(third)] as const;
  };
  const picture = (scale: number): UvCorners => {
    const at = pictureAt(scale);
    return [at(first), at(second), at(third), at(third)];
  };
  faces.add(materials.floor, cornersAt(floorHeight), undefined, picture(1));
  faces.add(materials.roof, cornersAt(roofHeight), ROOF_COLOR, picture(ROOF_PICTURE_SCALE));
}

/** Concrete beams under the ceiling. */
export function drawBeams({ content, faces, materials }: Site): void {
  const roof = content.floor + content.height;
  const underside = content.floor + (content.height - 0.2);
  for (const { from, to } of content.beams) {
    const [start, end] = [toPoint(from), toPoint(to)];
    const frame = LineFrame.between(start, end);
    const length = distanceBetween(start, end);
    for (const across of [-0.25, 0.25])
      faces.add(
        materials.roof,
        sideFace(frame, [0, length], across, [underside, underside], [roof, roof]),
        0xe2ddd2,
        pictureArea(0, 0, length / 3, 0.07),
      );
    faces.add(
      materials.roof,
      followingFace(frame, [0, length], [-0.25, 0.25], [underside, underside]),
      0xcfcabf,
      pictureArea(0, 0, length / 3, 0.17),
    );
  }
}
