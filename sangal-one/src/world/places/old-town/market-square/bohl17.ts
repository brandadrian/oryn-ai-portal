import type { Material } from 'three';
import { MarketFace, type FaceLine } from './market-face';
import { createLetters, type MarketSite } from './market-site';
import { drawPane, drawShutters } from './window-parts';

const STONE = 0xb5a992;
const SHUTTER = 0x565656;
const GROUND = 0xc3b6a2;
const IVORY = 0xe9e4d4;
const DORMER = 0xd9d2c2;
const NARROW_SIDES: [FaceLine, number][] = [
  [[54.37, -209.18, 65.67, -210.69], 4],
  [[65.7, -210.69, 64.5, -218.8], 3],
];

function drawBalcony(face: MarketFace, along: number): void {
  face.part([along, 1.35, 0.12], [1.5, 2.7, 0.1], 0x2f2620);
  face.part([along, 3.15, 0.5], [2.6, 0.14, 1], STONE);
  for (let i = -6; i < 7; i++) face.part([along + i * 0.2, 3.68, 0.96], [0.03, 0.9, 0.03], IVORY, 0, 'trim');
  face.part([along, 4.12, 0.96], [2.6, 0.05, 0.05], IVORY);
}

function drawGroundBay(face: MarketFace, bay: number, along: number): void {
  const { arches, glass } = face.site;
  if (bay === 3) drawBalcony(face, along);
  else if (bay < 6) {
    drawPane(face, [along, 1.85, 0.13], [1, 1.45], STONE);
    for (let i = -2; i < 3; i++)
      face.part([along + i * 0.18, 1.85, 0.2], [0.03, 1.4, 0.03], 0x2a2c2e, 0, 'trim');
  } else {
    face.sheet(arches.pane([1.25, 1.3, 2.5]), glass.gloom, [along, 0.02, 0.13]);
    face.lump(arches.ring([1.25, 1.3, 2.5], 0.28, 0.14), [along, 0, 0.06], [1, 1, 1], STONE);
  }
}

function drawStreetFront(face: MarketFace, spacing: number): void {
  const { length } = face;
  const { leaf } = face.site.tools.shapes;
  face.part([0, 1.95, 0.05], [length, 3.9, 0.1], GROUND);
  for (let i = 1; i < 6; i++) face.part([0, i * 0.64, 0.11], [length, 0.05, 0.02], 0xa69a87, 0, 'trim');
  face.part([0, 3.95, 0.12], [length + 0.1, 0.22, 0.26], STONE);
  for (let j = 0; j < 7; j++) {
    const along = (j - 3) * spacing;
    for (const up of [5.55, 8.45]) {
      drawPane(face, [along, up], [1.05, 1.6], STONE);
      drawShutters(face, [along, up], [1.2, 1.6], SHUTTER);
      face.part([along, up + 1, 0.14], [1.5, 0.1, 0.3], STONE);
    }
    face.part([along, 4.72, 0.26], [1, 0.16, 0.22], 0x7a4a34);
    for (let i = -2; i < 3; i++)
      face.lump(leaf, [along + i * 0.2, 4.88, 0.3], [0.26, 0.26, 0.26], i % 2 ? 0xc8402f : 0x4d7a35);
    drawGroundBay(face, j, along);
  }
}

function drawDormers(face: MarketFace, spacing: number): void {
  for (const j of [-3, -2, 2, 3]) {
    const along = j * spacing;
    face.part([along, 11.35, 0.2], [1.3, 1.9, 0.5], 0x6a5548);
    drawPane(face, [along, 11.3], [0.8, 1.35], DORMER, 1);
    face.part([along, 11.3, 0.46], [0.84, 1.4, 0.02], DORMER);
    face.part([along, 11.3, 0.48], [0.7, 1.25, 1], 0xdfe6ea, 0, 'pane');
    face.part([along, 11.3, 0.49], [0.7, 1.25, 1], 0xffffff, 0, 'sash');
  }
  face.part([0, 11.4, 0.25], [3 * spacing + 0.5, 2.5, 0.5], 0xf1ebdc);
  for (const j of [-1, 0, 1]) {
    const along = j * spacing;
    for (const [kind, color] of [
      ['pane', 0xdfe6ea],
      ['frame', STONE],
      ['frameFar', STONE],
      ['sash', 0xffffff],
    ] as const)
      face.part(
        [along, 11.35, kind === 'pane' || kind === 'frameFar' ? 0.53 : 0.5],
        [1, 1.55, 1],
        color,
        0,
        kind,
      );
    for (const side of [-1, 1])
      for (const kind of ['shutter', 'shutterFar'])
        face.part([along + side * 0.84, 11.35, 0.52], [0.5, 1.6, 1], SHUTTER, 0, kind);
  }
}

/** Triangular gable over the three middle windows with its small roof */
function drawPediment(face: MarketFace, spacing: number, walls: [Material, Material]): void {
  const [wall, tile] = walls;
  const width = 1.5 * spacing + 0.55;
  const out = 0.45;
  face.site.batch.triangle(
    wall,
    [face.at(-width, 12.8, out), face.at(width, 12.8, out), face.at(0, 14.75, out)],
    [0, 0, 3, 0, 1.5, 1],
  );
  face.part([0, 12.78, 0.4], [width * 2 + 0.3, 0.2, 0.5], STONE);
  for (const side of [-1, 1]) {
    face.part(
      [(side * width) / 2, 13.85, 0.42],
      [Math.hypot(width, 1.95) + 0.2, 0.18, 0.4],
      STONE,
      -side * Math.atan2(1.95, width),
    );
    const top = face.at(0, 14.75, 0.4);
    const end = face.at(side * width, 12.85, 0.4);
    const ridge = face.at(0, 14.75, -4.5);
    face.site.batch.quad(tile, [end, top, ridge, face.at(side * width, 12.85, -1.2)], 2, 2);
  }
}

/** Mansard floor with tiles, dormers and the pediment */
function drawMansard(face: MarketFace, spacing: number, walls: [Material, Material]): void {
  const { length } = face;
  const [, tile] = walls;
  face.site.batch.quad(
    tile,
    [
      face.at(-length / 2, 10.15, 0.3),
      face.at(length / 2, 10.15, 0.3),
      face.at(length / 2 - 0.2, 12.75, 0.02),
      face.at(-length / 2 + 0.2, 12.75, 0.02),
    ],
    length / 2.2,
    1.3,
  );
  face.part([0, 10, 0.2], [length + 0.5, 0.3, 0.6], STONE);
  face.part([0, 12.78, 0.16], [length + 0.3, 0.16, 0.5], 0x6a6258);
  drawDormers(face, spacing);
  drawPediment(face, spacing, walls);
  face.lump(face.site.tools.shapes.ball, [0, 13.5, 0.48], [0.6, 0.72, 0.1], 0x4d5a62);
  face.quad(createLetters('Vontobel', '#3a4046', 'bold 80px Arial'), [-1.9, 1.9], [6.55, 7.5], 0.06);
}

/** Narrow side to the square and back to the Brühltor */
function drawNarrowSide(site: MarketSite, line: FaceLine, count: number, tile: Material): void {
  const face = new MarketFace(site, line, -2.4, 'bohl17');
  const { length } = face;
  const spacing = (length - 1) / count;
  face.part([0, 1.95, 0.05], [length, 3.9, 0.1], GROUND);
  face.part([0, 3.95, 0.12], [length, 0.22, 0.26], STONE);
  face.part([0, 10, 0.2], [length + 0.3, 0.3, 0.5], STONE);
  face.site.batch.quad(
    tile,
    [
      face.at(-length / 2, 10.15, 0.3),
      face.at(length / 2, 10.15, 0.3),
      face.at(length / 2, 12.5, 0.03),
      face.at(-length / 2, 12.5, 0.03),
    ],
    length / 2.2,
    1.3,
  );
  for (let j = 0; j < count; j++) {
    const along = (j - (count - 1) / 2) * spacing;
    for (const up of [5.55, 8.45]) {
      drawPane(face, [along, up], [1.05, 1.6], STONE);
      drawShutters(face, [along, up], [1.2, 1.6], SHUTTER);
    }
    drawPane(face, [along, 1.85, 0.13], [1, 1.45], STONE);
  }
}

/** House Bohl 17: mansard roof, triangular gable and grey shutters. `pedimentWall` is the plaster of its gable. */
export function drawBohl17(site: MarketSite, pedimentWall: Material): void {
  const face = new MarketFace(site, [51.07, -229.73, 54.37, -209.19], -2.5, 'bohl17');
  const spacing = (face.length - 1.6) / 7;
  const tile = site.city.tileTints[1];
  if (!tile) return;
  drawStreetFront(face, spacing);
  drawMansard(face, spacing, [pedimentWall, tile]);
  for (const [line, count] of NARROW_SIDES) drawNarrowSide(site, line, count, tile);
}
