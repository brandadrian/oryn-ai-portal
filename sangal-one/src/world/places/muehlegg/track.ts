import { createSurface } from '../../rendering/materials';
import type { Site } from './site';
import { TRACK_M, type Slope } from './slope';

const STEEL = 0x8f979b;

/** Narrow concrete bridge with sleepers, rails and rope */
function drawBridge(site: Site, slope: Slope): void {
  const { concrete } = site.materials;
  const end = TRACK_M + 1;
  slope.face(
    concrete,
    [
      [-2, 1.35, 0],
      [end, 1.35, 0],
      [end, -1.5, 0],
      [-2, -1.5, 0],
    ],
    7,
    1,
  );
  for (const across of [-1.5, 1.35])
    slope.face(
      concrete,
      [
        [-2, across, -0.55],
        [end, across, -0.55],
        [end, across, 0],
        [-2, across, 0],
      ],
      7,
      0.2,
    );
  slope.face(
    concrete,
    [
      [-2, -1.5, -0.55],
      [end, -1.5, -0.55],
      [end, 1.35, -0.55],
      [-2, 1.35, -0.55],
    ],
    7,
    1,
  );
  for (const across of [-0.5, 0.5]) {
    slope.bar([-2, across, 0.05], [end, across, 0.05], 0.05, 0.15, 0x6a4a3a);
    slope.bar([-2, across, 0.13], [end, across, 0.13], 0.1, 0.06, 0x7c5644);
  }
  for (let along = -1.5; along < TRACK_M; along += 0.9)
    for (const across of [-0.5, 0.5])
      slope.bar([along - 0.07, across, 0.05], [along + 0.07, across, 0.05], 0.1, 0.34, 0x53504a);
  slope.bar([-2, 0, 0.14], [end, 0, 0.14], 0.035, 0.035, 0x3a3a3a);
  for (let along = 1; along < TRACK_M; along += 3.5)
    slope.part(slope.at(along, 0, 0.1), [0.14, 0.16, 0.3], 0x6b6f70);
}

/** Grey grating path at the edge with a picket railing */
function drawWalkway(slope: Slope): void {
  const end = TRACK_M - 1;
  slope.face(createSurface(null, 0x8b9091), [
    [0, 2.15, -0.06],
    [end, 2.15, -0.06],
    [end, 1.35, -0.06],
    [0, 1.35, -0.06],
  ]);
  slope.bar([0, 2.15, -0.12], [end, 2.15, -0.12], 0.2, 0.07, STEEL);
  for (const up of [0.14, 1.02]) slope.bar([0, 2.12, up], [end, 2.12, up], 0.05, 0.05, STEEL);
  for (let along = 0; along < end; along += 0.16) {
    const [x, y, z] = slope.at(along, 2.12, 0.14);
    slope.part([x, y + 0.43, z], [0.02, 0.88, 0.02], STEEL);
  }
  for (let along = 0; along < TRACK_M; along += 2) {
    const [x, y, z] = slope.at(along, 2.12, 0);
    slope.part([x, y + 0.45, z], [0.07, 1.3, 0.07], STEEL);
  }
}

/** Abutments and piers down to the brook, the wall below the neighbour house */
function drawSupports(site: Site, slope: Slope): void {
  const { groundAt } = site.tools;
  for (const along of [0.3, 6.5, 12.5]) {
    const [x, y, z] = slope.at(along, 0, -0.5);
    const [nearX, , nearZ] = slope.at(along, 1.4);
    const ground = Math.min(groundAt(x, z), groundAt(nearX, nearZ)) - 0.6;
    slope.part([x, (y + ground) / 2, z], [along < 1 ? 1.2 : 0.8, y - ground, 2.9], 0xa39e92);
  }
  for (let along = 1; along < TRACK_M - 1; along += 3)
    slope.bar([along, 1.3, -0.5], [along + 0.01, 2.1, -0.16], 0.1, 0.1, STEEL);
  const { concrete } = site.materials;
  slope.face(
    concrete,
    [
      [0, -1.5, 0],
      [17, -1.5, 0],
      [17, -1.5, 0.95],
      [0, -1.5, 0.95],
    ],
    6,
    0.35,
  );
  slope.face(
    concrete,
    [
      [0, -1.5, 0.95],
      [17, -1.5, 0.95],
      [17, -2.3, 0.95],
      [0, -2.3, 0.95],
    ],
    6,
    0.35,
  );
}

export function drawTrack(site: Site, slope: Slope): void {
  drawBridge(site, slope);
  drawWalkway(slope);
  drawSupports(site, slope);
}
