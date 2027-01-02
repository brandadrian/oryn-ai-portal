// White ribs on the floor for people who cannot see, with fields of studs at every bend
import { toPoint } from '../../../domain/underpass/layout';
import { distanceBetween, LineFrame } from '../../../shared/geometry';
import { crossingFace, followingFace } from '../../building-kit/line-faces';
import type { Site } from './site';

const LINE_COLOR = 0xf4f2ea;
const RIBS = [-0.16, -0.08, 0, 0.08, 0.16];
const STUD_DISTANCE_M = 0.16;
const HALF_FIELD_M = 0.4;
const HALF_STUD_M = 0.05;

export function drawGuideLines(site: Site): void {
  for (const line of site.content.guideLines)
    line.slice(1).forEach((corner, index) => {
      const from = toPoint(line[index] ?? corner);
      const to = toPoint(corner);
      drawPiece(site, LineFrame.between(from, to), distanceBetween(from, to));
    });
}

function drawPiece({ content, shapes }: Site, frame: LineFrame, length: number): void {
  const y = content.floor + 0.014;
  for (const rib of RIBS)
    shapes.plain(LINE_COLOR, ...crossingFace(frame, [0, length], [rib - 0.02, rib + 0.02], [y, y]));
  for (const end of [0, length])
    for (let i = -HALF_FIELD_M; i < HALF_FIELD_M + 0.01; i += STUD_DISTANCE_M)
      for (let j = -HALF_FIELD_M; j < HALF_FIELD_M + 0.01; j += STUD_DISTANCE_M)
        shapes.plain(
          LINE_COLOR,
          ...followingFace(
            frame,
            [end + i - HALF_STUD_M, end + i + HALF_STUD_M],
            [j - HALF_STUD_M, j + HALF_STUD_M],
            [y, y],
          ),
        );
}
