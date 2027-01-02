import { LatheGeometry, Vector2 } from 'three';
import { createSurface } from '../../../rendering/materials';
import { addMesh } from '../../../rendering/meshes';
import { MarketFace } from './market-face';
import { createLetters, type MarketSite } from './market-site';

const TOWER = { x: -56.45, z: -226.75, radius: 2, base: -2.95 };
const ANGLES = [-1.5, -0.75, 0, 0.55];
const STONE = 0xc9c3b4;
const GLASS = 0xdfe6ea;
const DOME: [number, number][] = [
  [TOWER.radius + 0.2, 0],
  [TOWER.radius + 0.1, 0.5],
  [TOWER.radius - 0.3, 1.25],
  [TOWER.radius - 1, 1.85],
  [0.35, 2.15],
  [0.12, 2.3],
  [0.1, 2.9],
  [0.01, 3],
];

/** Round corner tower with a dome */
export function drawHecht(site: MarketSite): void {
  const { x, z, radius, base } = TOWER;
  const around = (angle: number, out: number, up: number): [number, number, number] => [
    x + (radius + out) * Math.sin(angle),
    up,
    z + (radius + out) * Math.cos(angle),
  ];
  for (let i = 0; i < 5; i++)
    for (const angle of ANGLES) {
      const up = i < 4 ? base + 4.45 + 2.99 * (i + 0.5) : 14.95;
      for (const kind of ['pane', 'frame', 'frameFar', 'sash']) {
        const color = kind === 'frame' || kind === 'frameFar' ? STONE : kind === 'pane' ? GLASS : 0xffffff;
        site.batch.part(kind, around(angle, 0.03, up), [0.85, i < 4 ? 1.75 : 1.5, 1], [angle, 0], color);
      }
    }
  for (const angle of ANGLES) {
    site.batch.part('pane', around(angle, 0.05, base + 2.1), [1.15, 2.5, 1], [angle, 0], 0xe8dcc4);
    site.batch.part('frameFar', around(angle, 0.05, base + 2.1), [1.15, 2.5, 1], [angle, 0], 0x54595c);
  }
  for (const [up, reach, height, color] of [
    [16.25, radius + 0.25, 0.24, 0x55575a],
    [13.55, radius + 0.16, 0.22, STONE],
    [1.5, radius + 0.14, 0.24, STONE],
  ] as const)
    site.lumps.add(
      'hecht',
      site.bodies.cylinder,
      [
        [x, up, z],
        [reach * 2, height, reach * 2],
      ],
      color,
    );
  const dome = new LatheGeometry(
    DOME.map(([across, up]) => new Vector2(across, up)),
    20,
  );
  addMesh(site.scene, dome, createSurface(null, 0x4a4e52), [x, 16.3, z]);
}

/** Painted name of the hotel on the gable above the market square */
export function drawHotelName(site: MarketSite): void {
  const face = new MarketFace(site, [-135.02, -187.7, -139.9, -195.2], -0.8, 'markt');
  for (const [text, up, height] of [
    ['HOTEL', 15.1, 1.1],
    ['RESTAURANT', 14.1, 0.8],
  ] as const)
    face.quad(
      createLetters(text, '#6b5f52', 'bold 92px Georgia'),
      [-2.6, 2.6],
      [up - height / 2, up + height / 2],
      0.06,
    );
}
