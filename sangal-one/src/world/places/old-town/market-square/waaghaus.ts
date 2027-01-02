import { CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import type { Position } from '../../../../shared/geometry';
import { createPlacedSurface } from '../../../rendering/materials';
import { addMesh } from '../../../rendering/meshes';
import type { Size } from '../../../building-kit/shape-builder';
import { MarketFace, type FaceLine } from './market-face';
import { carve, type MarketSite } from './market-site';
import { createWaaghausClock } from './waaghaus-clock';
import { drawEastGable, drawWestGable, GREY, WOOD } from './waaghaus-gables';
import { drawPane, drawRoundDoor, drawShutters } from './window-parts';

const DORMER_ROWS = [
  [6, 0.5, 9.9],
  [3, 1, 12.6],
] as const;
const LONG_SIDES: [FaceLine, number, number[]][] = [
  [[19.99, -195.55, 56.93, -184.55], -2.6, [1, 6]],
  [[58.17, -200.16, 24.43, -210.2], -2.8, [2, 6]],
];
const WINDOWS = 9;
const STONE = 0xc9c0ab;
const ONION: [number, number][] = [
  [1.5, 0],
  [1.42, 0.12],
  [0.86, 0.42],
  [0.84, 0.55],
  [1.1, 0.8],
  [1.2, 1.12],
  [1.08, 1.45],
  [0.72, 1.78],
  [0.4, 2.05],
  [0.24, 2.4],
  [0.3, 2.62],
  [0.16, 2.85],
  [0.1, 3.6],
  [0.03, 4.3],
];

function drawDormers(face: MarketFace): void {
  for (const [count, shift, height] of DORMER_ROWS)
    for (let i = 0; i < count; i++) {
      let along = ((i + shift * 0.5 + 0.25) * face.length) / count - face.length / 2;
      if (shift === 1 && i === 1) along += 3;
      const out = -(height - 8.4) / 1.02;
      face.part([along, height, out - 0.1], [1.15, 1, 1.5], 0x6a4b3c);
      face.part([along, height + 0.02, out + 0.66], [0.72, 0.68, 1], 0xdfe6ea, 0, 'pane');
      face.part([along, height + 0.02, out + 0.64], [0.72, 0.68, 1], 0xe9e4d8, 0, 'frameFar');
      face.part([along, height + 0.68, out - 0.25], [1.5, 0.1, 2.1], 0x8d4a35);
      face.part([along, height + 0.6, out + 0.78], [1.5, 0.1, 0.14], 0x5a4034);
    }
}

/** Long sides: row of windows with grey shutters, arched doors and dormers */
function drawLongSides(site: MarketSite): void {
  for (const [line, base, doors] of LONG_SIDES) {
    const face = new MarketFace(site, line, base, 'waag');
    const spacing = (face.length - 2) / WINDOWS;
    for (let j = 0; j < WINDOWS; j++) {
      const along = (j + 0.5) * spacing - face.length / 2 + 1;
      drawPane(face, [along, 6.05], [1.35, 1.35], GREY);
      drawShutters(face, [along, 6.05], [1.25, 1.35], WOOD);
    }
    for (const j of doors) {
      const along = (j + 0.05) * spacing - face.length / 2 + 1;
      face.part([along, 1.7, -0.1], [2.3, 3.4, 0.2], 0xf4f0e6);
      drawRoundDoor(face, [along, 0, 0.05], [1.1, 1.85, 2.95], GREY, 0.34);
    }
    face.part([0, 8.2, 0.12], [face.length - 0.6, 0.28, 0.34], 0x6b5b4a);
    face.part([0, 0.18, 0.06], [face.length, 0.4, 0.12], 0xa9a59b);
    drawDormers(face);
  }
}

const LANTERN = { x: 40.6, z: -197.7, turn: -0.29 };

function drawLanternPosts(site: MarketSite): void {
  const { x: middleX, z: middleZ, turn } = LANTERN;
  const { cube } = site.tools.shapes;
  const add = (body: CylinderGeometry | typeof cube, at: Position, size: Size, angle = 0): void => {
    site.lumps.add('waag', body, [at, size], STONE, [angle]);
  };
  for (let i = 0; i < 8; i++) {
    const angle = turn + (i * Math.PI) / 4 + Math.PI / 8;
    const x = middleX + 1.06 * Math.sin(angle);
    const z = middleZ + 1.06 * Math.cos(angle);
    add(site.bodies.cylinder, [x, 15, z], [0.24, 1.9, 0.24]);
    add(cube, [x, 14.28, z], [0.34, 0.4, 0.34], angle);
    const between = angle + Math.PI / 8;
    const [railX, railZ] = [middleX + 1.02 * Math.sin(between), middleZ + 1.02 * Math.cos(between)];
    add(cube, [railX, 14.3, railZ], [0.72, 0.34, 0.1], between);
    add(cube, [railX, 15.72, railZ], [0.72, 0.3, 0.14], between);
  }
}

/** Ridge turret: eight-sided lantern with a copper onion, ball and vane */
function drawLantern(site: MarketSite): void {
  const { x, z, turn } = LANTERN;
  const { ball, cube } = site.tools.shapes;
  const octagon = new CylinderGeometry(0.5, 0.5, 1, 8);
  const skirt = new CylinderGeometry(0.42, 0.5, 1, 8);
  const level = (
    body: CylinderGeometry | typeof ball,
    up: number,
    [width, height]: [number, number],
    color: number,
  ): void => {
    site.lumps.add(
      'waag',
      body,
      [
        [x, up, z],
        [width, height, width],
      ],
      color,
      [turn],
    );
  };
  level(skirt, 13.25, [3, 1.3], 0x4f4a45);
  level(octagon, 13.98, [2.7, 0.18], STONE);
  drawLanternPosts(site);
  level(octagon, 16, [2.75, 0.22], STONE);
  level(ball, 15.2, [0.6, 0.7], 0x6b5a35);
  const onion = new LatheGeometry(
    ONION.map(([radius, up]) => new Vector2(radius, up)),
    16,
  );
  const copper = createPlacedSurface(site.tools.kit.plasters.get(16, false), 0x6fa890);
  addMesh(site.scene, onion, copper, [x, 16.1, z]).rotation.y = turn;
  level(ball, 20.3, [0.26, 0.26], 0xe4b85e);
  site.lumps.rod(
    'waag',
    [
      [x, 20.3, z],
      [x, 21.6, z],
    ],
    0.025,
    0xd9b25a,
  );
  site.lumps.add(
    'waag',
    cube,
    [
      [x + 0.3 * Math.cos(turn), 21.3, z - 0.3 * Math.sin(turn)],
      [0.6, 0.3, 0.03],
    ],
    0xd9b25a,
    [turn],
  );
}

/** Waaghaus: stepped gables, clock, arched doors and the ridge turret */
export function drawWaaghaus(site: MarketSite): void {
  const { whiteWall } = site.tools.kit.materials;
  // The simplified spire of the measured city gives way to the built turret
  for (const material of [whiteWall, ...site.city.tileTints, site.city.flatRoof])
    carve(
      site.batch,
      material,
      (corners) =>
        corners.every((corner) => Math.hypot(corner[0] - 40.6, corner[2] + 197.7) < 2) &&
        corners.some((corner) => corner[1] > 15),
    );
  const clockFace = createWaaghausClock();
  drawWestGable(site, clockFace);
  drawEastGable(site);
  drawLongSides(site);
  drawLantern(site);
}
