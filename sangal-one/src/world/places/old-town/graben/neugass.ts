import { drawHedge, drawTable } from './garden';
import { Plane } from './plane';
import type { GrabenWork } from './work';

const FRAME = 0xf1f1ec;

/** Garden of the «Neugass»: white frame with a glass roof in front of the salmon house */
export function drawNeugassGarden(work: GrabenWork): void {
  const plane = new Plane(work.site, work.letters, [-185.5, -43.2, -190.86, -33.15], [-0.3, 12.6]);
  const height = 3;
  const depth = 3.6;
  const from = -plane.length / 2 + 0.3;
  const to = plane.length / 2 - 0.3;
  const up = plane.foot(0, 0) + 0.1;
  for (let i = 0; i < 5; i++) {
    const along = from + ((to - from) * i) / 4;
    plane.part([along, up + height / 2, depth], [0.11, height, 0.11], FRAME);
    plane.part([along, up + height + 0.1, depth / 2], [0.09, 0.14, depth], FRAME);
    plane.stop(along, depth - 0.05, 0.15);
  }
  for (const out of [depth, 0.4])
    plane.part([0, up + height + 0.02, out], [to - from + 0.1, 0.18, 0.12], FRAME);
  plane.part([0, up + height - 0.02, depth + 0.08], [3.6, 0.4, 0.06], 0x3d4442);
  plane.text('NEUGASS', [0, up + height - 0.02, depth + 0.12], 0.3, '#f3ead6', {
    font: 'bold $ Georgia',
    spacing: 5,
  });
  plane.part([0, up + height + 0.2, depth / 2 + 0.1], [to - from + 0.4, 0.05, depth], 0xe3e9e7);
  for (let i = 0; i < 4; i++)
    for (const out of [1.1, 2.6])
      drawTable(work, plane.at(from + 1.2 + i * 2.45, out), i + out, 2, {
        color: 0x4b4a45,
        reach: 0.7,
        top: 0xd9c9a8,
      });
  for (let i = 0; i < 4; i++)
    if (i !== 2)
      drawHedge(work, plane.at(from + 0.2 + i * 2.5, depth), plane.at(from + 2.2 + i * 2.5, depth), {
        height: 0.75,
        width: 0.4,
        isSolid: false,
      });
}
