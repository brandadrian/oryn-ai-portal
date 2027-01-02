import { carve, type MarketSite } from './market-site';
import type { PhotoKit } from './photo-kit';
import { drawBooths } from './rondelle-booths';
import { drawPavilionRibs, drawPavilionRoof, PAVILION, ringCorner } from './rondelle-roof';

const isNear = ([x, , z]: readonly number[]): boolean =>
  Math.hypot((x ?? 0) - PAVILION.x, (z ?? 0) - PAVILION.z) < 10;

/** Removes what the measured city and the street furniture drew where the pavilion stands */
function removeFurniture(site: MarketSite): void {
  for (const copies of site.batch.boxes.values())
    for (let i = copies.length - 1; i >= 0; i--) {
      const [matrix, , isKept] = copies[i] ?? [];
      const elements = matrix?.elements;
      if (
        elements &&
        Math.hypot((elements[12] ?? 0) - PAVILION.x, (elements[14] ?? 0) - PAVILION.z) < 8.6 &&
        !isKept
      )
        copies.splice(i, 1);
    }
  const glass = site.tools.kit.materials.shopWindows[0];
  if (glass) carve(site.batch, glass, (corners) => corners.every(isNear));
}

/** Standing tables in front of the burger shop */
function drawTables(site: MarketSite): void {
  const { cylinder } = site.bodies;
  const { cube } = site.tools.shapes;
  for (const [turn, radius] of [
    [5.3, 8.6],
    [6.1, 8.9],
    [6.8, 8.5],
  ] as const) {
    const [x, , z] = ringCorner(radius, turn, 0);
    const ground = site.tools.groundAt(x, z);
    site.lumps.add(
      'rondelle',
      cylinder,
      [
        [x, ground + 1.08, z],
        [0.72, 0.05, 0.72],
      ],
      0x232527,
    );
    for (const side of [-1, 1])
      site.lumps.add(
        'rondelle',
        cube,
        [
          [x, ground + 0.53, z],
          [0.05, 1.15, 0.05],
        ],
        0x3a3f43,
        [turn, side * 0.3],
      );
    site.lumps.add(
      'rondelle',
      cylinder,
      [
        [x, ground + 1.16, z],
        [0.08, 0.12, 0.08],
      ],
      0xea4b3c,
    );
    site.tools.addObstacle({ x, z }, 0.4);
  }
}

/**
 * Rondelle: the market pavilion by Paul Biegger of 1951, a nonagon with a floating tin roof.
 * Returns what still has to be removed once the street furniture is drawn.
 */
export function drawRondelle(kit: PhotoKit): () => void {
  const { site } = kit;
  // Simplified shapes of the measured city and of the street give way
  for (const material of site.batch.faces.keys())
    if (material.userData.placed) carve(site.batch, material, (corners) => corners.every(isNear));
  drawPavilionRoof(site);
  drawPavilionRibs(site);
  drawBooths(kit);
  drawTables(site);
  return () => {
    removeFurniture(site);
  };
}
