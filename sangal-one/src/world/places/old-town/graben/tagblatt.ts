import type { MeshStandardMaterial } from 'three';
import { createPlacedSurface } from '../../../rendering/materials';
import type { Plane } from './plane';
import { drawRow } from './row';
import { drawAwning, drawGlass } from './shopfront';
import { nearestWall, type GrabenWork } from './work';

export interface TagblattWalls {
  south: Plane;
  east: Plane;
  north: Plane;
}

/** Dark glass front with a wide canopy and a light awning */
function drawCafeFront(
  work: GrabenWork,
  plane: Plane,
  [from, to, count]: readonly [number, number, number],
  isSouth: boolean,
): void {
  const bottom = plane.base - 0.15;
  const top = plane.eave - 7.75;
  const width = (to - from) / count;
  plane.quad(
    work.site.tools.kit.materials.stoneWall,
    [-plane.length / 2, plane.length / 2],
    [bottom - 0.4, bottom + 0.5],
    0.05,
  );
  for (let i = 0; i < count; i++) {
    const left = from + i * width;
    const isDoor = isSouth && i === 3;
    drawGlass(work, plane, [left + 0.08, left + width - 0.08], [bottom + (isDoor ? 0.05 : 0.5), top], {
      kind: isDoor ? 4 : 3,
      frame: 0x2c3032,
      fields: isDoor ? 2 : 1,
      top: 0.5,
    });
    if (isDoor) plane.part([left + width / 2 + 0.1, bottom + 1.15, 0.2], [0.05, 0.6, 0.05], 0xc9ccc9);
  }
  plane.part([(from + to) / 2, top + 0.3, 0.5], [to - from + 0.5, 0.44, 0.5], 0x3c4143);
  drawAwning(work, plane, {
    from: from - 0.1,
    to: to + 0.1,
    up: top + 0.12,
    out: 2,
    drop: 0.55,
    color: 0xe3e0d6,
  });
  const middle = (from + to) / 2;
  const writing = { font: 'bold $ Arial', spacing: 2 };
  plane.text('news', [middle + (isSouth ? -5 : 0), top + 0.3, 0.77], 0.34, '#7fd0c8', writing);
  plane.text('CAFÉ · MUSIKBAR', [middle + (isSouth ? 2.2 : 0), top + 0.3, 0.77], 0.25, '#f2efe4', {
    font: '600 $ Arial',
    spacing: 3,
  });
}

function drawTitles({ south, east }: TagblattWalls, eave: number): void {
  const title = { font: 'bold $ Georgia', spacing: 6 };
  south.text('TAGBLATT', [0, eave - 6.65, 0.2], 0.58, '#5b6b73', title);
  south.part([0, eave - 6.92, 0.14], [4.6, 0.05, 0.1], 0x8c9699, 'trim');
  east.text('TAGBLATT', [0, eave - 6.65, 0.2], 0.5, '#5b6b73', title);
  const start = -east.length / 2;
  east.part([start + 0.8, eave - 7.35, 0.07], [0.9, 0.2, 0.03], 0x24407c);
  east.text('Oberer Graben', [start + 0.8, eave - 7.35, 0.1], 0.11, '#f4f4f0');
}

/** Tagblatt house with the News, Oberer Graben 8, and the row at Poststrasse */
export function drawTagblattHouse(work: GrabenWork): TagblattWalls & { wall: MeshStandardMaterial } {
  const id = work.content.houses.tagblatt;
  const south = nearestWall(work, id, -219.8, -80.2);
  const east = nearestWall(work, id, -214.6, -90);
  const north = nearestWall(work, id, -225.6, -91);
  const wall = createPlacedSurface(work.site.tools.kit.plasters.get(26, false), 0xf3f2ee);
  const look = { wall, shutter: 0x7d8f8c, stone: 0xa7a8a4, hasGround: false };
  const eave = Math.max(south.eave, east.eave);
  south.eave = east.eave = north.eave = eave;
  drawRow(south, [-south.length / 2, south.length / 2], { ...look, count: 5, dormers: 3 });
  drawRow(east, [-east.length / 2, east.length / 2], { ...look, count: 4, dormers: 1, shut: [1] });
  drawRow(north, [-north.length / 2, north.length / 2], {
    ...look,
    count: 6,
    hasGround: true,
    hasGroundShutters: true,
    dormers: 3,
    doors: [4],
    shut: [2, 8],
  });
  drawCafeFront(work, south, [-south.length / 2 + 0.9, south.length / 2 - 0.3, 7], true);
  drawCafeFront(work, east, [-east.length / 2 + 0.3, east.length / 2 - 1.2, 5], false);
  drawTitles({ south, east, north }, eave);
  return { south, east, north, wall };
}
