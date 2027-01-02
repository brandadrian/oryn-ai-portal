import { createRandomFor } from '../../../shared/random';
import { ribbonWindow, type Facade } from './facade';
import { facadesOf, type Site } from './site';

const CONCRETE = 0xf1efe9;
const PINK = [0xd98fb8, 0xc873a4, 0xe8b4cf];
const GREEN = [0x3f6a2c, 0x4f7d34, 0x35591f];

/** Deep window: dark opening with slanted reveals */
function drawDeepWindow(
  facade: Facade,
  [middle, y]: readonly [number, number],
  [width, height]: readonly [number, number],
): void {
  facade.put('part', [middle, y, 0.07], [width, height, 0.14], 0x1b2226);
  facade.put('pane', [middle, y, 0.15], [width - 0.3, height - 0.3, 1], 0x4f6068);
  facade.put('part', [middle - width / 2 - 0.12, y, 0.2], [0.24, height + 0.5, 0.4], 0xb5b3ac);
  facade.put('part', [middle + width / 2 + 0.12, y, 0.2], [0.24, height + 0.5, 0.4], 0xd3d1ca);
  facade.put('part', [middle, y + height / 2 + 0.12, 0.28], [width + 0.5, 0.24, 0.56], 0xa9a7a0);
  facade.put('part', [middle, y - height / 2 - 0.1, 0.2], [width + 0.5, 0.2, 0.4], 0xdad8d1);
}

/** Planted parapet of the walkway; the order of the calls of `random` must not change */
function drawPlanting(facade: Facade, y: number): void {
  const random = createRandomFor(facade.wall.centre.x * 10);
  const pick = (colors: number[]): number => colors[Math.floor(random() * 3)] ?? 0;
  for (let middle = -facade.length / 2 + 0.3; middle < facade.length / 2; middle += 0.42) {
    const high = y + 1.65 + random() * 0.25;
    const front = 3.05 + random() * 0.35;
    facade.put('laub', [middle, high, front], [0.9, 0.75, 0.9], pick(GREEN));
    const beside = middle + random() * 0.3;
    const low = y + 1.35 - random() * 0.45;
    facade.put('laub', [beside, low, 3.5], [0.55, 0.5, 0.5], random() < 0.5 ? 0x4f7d34 : 0x3f6a2c);
    if (random() < 0.75) {
      const flower = y + 1.75 + random() * 0.35;
      facade.put('laub', [middle, flower, 3.4], [0.34, 0.3, 0.3], pick(PINK));
    }
  }
}

/** Open walkway on pillars: back wall with glass doors, ceiling, pillars and planter */
function drawWalkway(facade: Facade, site: Site): void {
  const { length, base, eave } = facade;
  const y = base + 3.3;
  facade.put('part', [0, y - 1.7, 0.02], [length, 3.4, 0.06], 0x20262a);
  facade.put('pane', [0, y - 1.9, 0.06], [length - 0.6, 2.7, 1], 0x55656c);
  facade.row(1.7, (middle, _index, width) => {
    facade.put('part', [middle - width / 2, y - 1.7, 0.1], [0.12, 3.3, 0.1], 0x6b5a46);
  });
  facade.put('part', [0, y + 0.1, 1.6], [length + 0.02, 0.25, 3.2], 0x9f9d96);
  facade.put('part', [0, y + 0.75, 3.2], [length + 0.02, 1.5, 0.3], 0xd0cec7);
  facade.skin([y, y + 1.52], { material: site.materials.concrete, color: CONCRETE, out: 3.37, across: 5 });
  facade.row(3.4, (middle) => {
    facade.put('part', [middle, y - 1.9, 3], [0.55, 4.2, 0.55], 0xc4c2bb);
    const [x, , z] = facade.at(middle, 0, 3);
    site.tile.trunks.push([x, z, 0.3]);
  });
  drawPlanting(facade, y);
  for (let middle = -length / 2 + 1.5; middle < length / 2; middle += 3.4)
    facade.put('part', [middle, y - 0.05, 1.7], [0.3, 0.08, 0.3], 0xffe2a0);
  if (eave > y + 2.6) ribbonWindow(facade, eave - 1.1, [length * 0.7, 1], { color: 0x8a7a58, fieldM: 1.9 });
}

/** The few deep windows of a wall without walkway */
function drawWindows(facade: Facade, direction: number): void {
  const { length, base, eave } = facade;
  const { isRaised } = facade.wall;
  if (eave > 20 && eave - base > 9 && length > 6 && Math.abs(direction - 119) > 4) {
    if (length > 12) drawDeepWindow(facade, [length * 0.22, base + 2.6], [1.6, 1.2]);
  } else if (isRaised && eave - base < 5 && length > 7)
    ribbonWindow(facade, base + 1.2, [length * 0.72, 1.1], {
      color: 0x8a7a58,
      fieldM: 2,
      middle: length * 0.06,
    });
  else if (!isRaised && length > 6) {
    drawDeepWindow(facade, [-length * 0.22, base + 2.2], [1.6, 1.5]);
    if (eave - base > 8) {
      drawDeepWindow(facade, [length * 0.2, base + 6], [1.3, 1.1]);
      drawDeepWindow(facade, [length * 0.2, base + 9.4], [1.3, 1.1]);
    }
  }
}

function drawWall(facade: Facade, site: Site): void {
  const { length, base, eave, wall } = facade;
  if (length < 0.4) return;
  const compass = (Math.atan2(Math.sin(wall.turn), -Math.cos(wall.turn)) * 180) / Math.PI;
  const direction = Math.round((compass + 360) % 360);
  const hasWalkway = Math.abs(direction - 239) < 4 && !wall.isRaised && length > 12 && wall.centre.x < 250;
  const low = hasWalkway ? base + 3.5 : base;
  facade.skin([low, eave + 0.25], {
    material: site.materials.concrete,
    color: CONCRETE,
    out: 0.06,
    across: 5,
  });
  if (length > 2) facade.put('part', [0, eave + 0.28, 0.05], [length + 0.1, 0.1, 0.4], 0x9d9b94);
  if (hasWalkway) drawWalkway(facade, site);
  else drawWindows(facade, direction);
}

/** Theatre of 1968: folded cubes of exposed concrete with a few deep windows */
export function drawTheatre(site: Site): void {
  for (const facade of facadesOf(site, '33118383')) drawWall(facade, site);
  // Small superstructures on the fly tower
  site.batch.part('part', [262, 25.2, -280], [7, 2.6, 4], 1.05, 0xbcbab3);
  site.batch.part('part', [268, 24.8, -274], [1.2, 2, 1.2], 1.05, 0xa9a7a0);
}
