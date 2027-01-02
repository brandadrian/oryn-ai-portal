import { LineFrame } from '../../../shared/geometry';
import { findWallPieces, type WallLine, type WallPiece } from '../../../domain/underpass/wall-segments';
import { WHOLE_PICTURE, type UvCorners } from '../../building-kit/face-batch';
import { followingFace, sideFace, type Range } from '../../building-kit/line-faces';
import { PICTURE_M, SHADOW_COLOR, type Site } from './site';

interface Wall extends WallLine {
  top: (along: number) => number;
  color: number;
}

const FLOOR_SHADOW_M = 0.75;
const ROOF_SHADOW_M = 0.9;

/** A wall with soft shadows in the corners. It leaves a gap where another room or a way begins. */
export function drawWall(site: Site, wall: Wall): void {
  const frame = LineFrame.between(wall.from, wall.to);
  for (const piece of findWallPieces(wall, site.layout.floors)) drawPiece(site, wall, frame, piece);
}

function drawPiece({ faces, materials }: Site, wall: Wall, frame: LineFrame, piece: WallPiece): void {
  const { start, end, innerSide } = piece;
  const along: Range = [start, end];
  const bottom: Range = [wall.bottom(start), wall.bottom(end)];
  const top: Range = [wall.top(start), wall.top(end)];
  const [pictureStart, pictureEnd] = [start / PICTURE_M, end / PICTURE_M];
  const picture: UvCorners = [
    [pictureStart, bottom[0] / PICTURE_M],
    [pictureEnd, bottom[1] / PICTURE_M],
    [pictureEnd, top[1] / PICTURE_M],
    [pictureStart, top[0] / PICTURE_M],
  ];
  faces.add(materials.wall, sideFace(frame, along, 0, bottom, top), wall.color, picture);

  const addShadow = (width: number, heights: Range) => {
    const across: Range = [0.01 * innerSide, width * innerSide];
    faces.add(materials.soft, followingFace(frame, along, across, heights), SHADOW_COLOR, FADE_AWAY);
  };
  addShadow(FLOOR_SHADOW_M, [bottom[0] + 0.012, bottom[1] + 0.012]);
  if (wall.floor.ring) addShadow(ROOF_SHADOW_M, [top[0] - 0.01, top[1] - 0.01]);
}

/** Dark at the wall */
const FADE_AWAY = WHOLE_PICTURE;
