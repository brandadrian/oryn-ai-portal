import type { Span } from '../../building-kit/masonry/wall-surface';
import { colorNumber } from '../../building-kit/wall-frame';
import type { Front } from './front';

// Metres below the edge of the roof, measured on photos
const WINDOW_TOP_M = 2.2;
const WINDOW_BOTTOM_M = 4;
const SMALLEST_WINDOW_M = 0.9;
const GLASS_M = 0.28;
const PANEL_M = 3.2;
const JOINT_M = 0.05;
const PROFILE_M = 0.13;
const MULLION_M = 0.1;
const PANEL_ROWS_M = 0.74;
const WARM_SHARE = 0.25;
const WARM_GLASS = 0xe9dcc4;

/** Joints of the glass panels, upright and level */
function drawJoints(front: Front, along: Span, [bottom, top]: Span): void {
  const { near, site } = front;
  const joints = near.with(site.materials.line);
  const rows = Math.max(1, Math.round((top - bottom) / PANEL_ROWS_M));
  for (let row = 1; row < rows; row++) {
    const up = bottom + ((top - bottom) * row) / rows;
    joints.face(front.cut(along, 0.015), [up - JOINT_M / 2, up + JOINT_M / 2], 0.015);
  }
  const count = Math.max(1, Math.round((along[1] - along[0]) / PANEL_M));
  for (let i = 1; i < count; i++) {
    const place = along[0] + ((along[1] - along[0]) * i) / count;
    joints.face([place - JOINT_M / 2, place + JOINT_M / 2], [bottom, top], 0.015);
  }
}

function drawPanels(front: Front, along: Span, up: Span): void {
  if (up[1] - up[0] < 0.05) return;
  front.mason.face(front.cut(along, 0), up, 0);
  drawJoints(front, along, up);
}

/** Row of windows of the first floor, set back behind the panels */
function drawWindowRow(front: Front, along: Span, [bottom, top]: Span): void {
  const { mason, near, site } = front;
  const count = Math.max(1, Math.round((along[1] - along[0]) / (PANEL_M / 2)));
  const step = (along[1] - along[0]) / count;
  const [middle, height] = [(bottom + top) / 2, top - bottom];
  const posts = mason.with(site.materials.frame);
  for (let i = 0; i < count; i++) {
    const place = along[0] + (i + 0.5) * step;
    const color = site.random() < WARM_SHARE ? WARM_GLASS : colorNumber(site.facade.glassColor);
    mason.part('pane', [place, middle, -GLASS_M], [step, height, 1], color);
  }
  for (const edge of [bottom, top]) mason.ledge(front.cut(along, 0), edge, [-GLASS_M, 0]);
  for (let i = 0; i <= count; i++) {
    const place = along[0] + i * step;
    const isCorner = place < 0.01 || place > front.length - 0.01;
    if (isCorner) continue;
    const post: Span = [place - MULLION_M / 2, place + MULLION_M / 2];
    (i % 2 ? near.with(site.materials.frame) : posts).block({
      along: post,
      up: [bottom, top],
      out: [-GLASS_M, i % 2 ? -GLASS_M + 0.08 : -0.06],
    });
  }
  for (const edge of [bottom, top])
    front.bar(front.cut(along, 0.05), [edge - PROFILE_M / 2, edge + PROFILE_M / 2], [0, 0.05]);
}

/** Posts that close both ends of the row of windows at the corners of the building */
export function drawPodiumCorners(front: Front, top: number): void {
  const corners = front.mason.with(front.site.materials.line);
  const up: Span = [top - WINDOW_BOTTOM_M, top - WINDOW_TOP_M];
  for (const corner of [
    [0, 0.12],
    [front.length - 0.12, front.length],
  ] as const)
    corners.block({ along: front.cut(corner, 0), up, out: [-GLASS_M, 0] });
}

/** First floor between the shops and the edge of the roof */
export function drawPodiumFloor(front: Front, along: Span, [bottom, top]: Span): void {
  const windowTop = top - WINDOW_TOP_M;
  const windowBottom = Math.max(bottom, top - WINDOW_BOTTOM_M);
  if (windowTop - windowBottom < SMALLEST_WINDOW_M) drawPanels(front, along, [bottom, top]);
  else {
    drawPanels(front, along, [windowTop, top]);
    drawWindowRow(front, along, [windowBottom, windowTop]);
    drawPanels(front, along, [bottom, windowBottom]);
  }
  front.bar(front.cut(along, 0.06), [bottom - 0.02, bottom + PROFILE_M], [0, 0.06]);
}
