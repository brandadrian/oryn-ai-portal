import { LatheGeometry, Vector2 } from 'three';
import type { CityBatch } from '../../../building-kit/city-batch';
import { drawCornerTower, TOWER_ROOFS, type CornerTower } from './corner-towers';
import type { TowerBodies } from './tower-bodies';

const towards = (x: number, z: number): [number, number] => {
  const length = Math.hypot(x, z);
  return [x / length, z / length];
};

const hinterlauben12 = (at: readonly [number, number]): CornerTower => ({
  at,
  radius: 1.45,
  bottom: 4.4,
  top: 17.6,
  body: 0xe6dfd0,
  trim: 0xa59f90,
  roof: 'pointed',
  roofColor: 0x84968a,
  roofHeight: 3.8,
  storeys: 4,
  out: towards(-0.86, at[1] < -25 ? -0.5 : 0.5),
});

const gallusstrasse20 = (at: readonly [number, number]): CornerTower => ({
  at,
  radius: 1.3,
  sides: 8,
  bottom: 10.4,
  top: 16.9,
  body: 0xe9e6d8,
  trim: 0x2c5f80,
  beam: 0x2c5f80,
  sash: 0xe3cf86,
  roofColor: 0x86ab96,
  roofHeight: 3.4,
  storeys: 2,
  out: at[0] > -80 ? towards(0.95, 0.3) : towards(-0.4, 0.9),
});

const TOWERS: readonly CornerTower[] = [
  hinterlauben12([-135.4, -28.2]),
  hinterlauben12([-130.3, -20.2]),
  // Gallusstrasse 26
  {
    at: [-86.3, 180.8],
    radius: 1.4,
    sides: 12,
    bottom: 8.5,
    top: 13,
    body: 0xf1f0ee,
    trim: 0x9aa0aa,
    beam: 0x9aa0aa,
    roofColor: 0x74a590,
    roofHeight: 4.2,
    storeys: 1,
    out: towards(0.8, -0.6),
    windowWidth: 0.5,
  },
  // Gallusstrasse 28
  {
    at: [-98.6, 199.2],
    radius: 1.55,
    sides: 8,
    bottom: 13.2,
    top: 19.4,
    body: 0xe3e5e2,
    trim: 0xb0b6b4,
    beam: 0xb0b6b4,
    roofColor: 0x96685c,
    roofHeight: 5,
    storeys: 2,
    out: towards(0.6, 0.8),
  },
  gallusstrasse20([-78.4, 133.7]),
  gallusstrasse20([-83.2, 136.2]),
  // Bankgasse 7
  {
    at: [-112.5, 120.3],
    radius: 1.75,
    sides: 8,
    bottom: 7.4,
    top: 17.2,
    body: 0xf0efeb,
    trim: 0x4d555a,
    beam: 0x4d555a,
    sash: 0x6a4a40,
    roof: 'onion',
    roofColor: 0x5f666b,
    roofHeight: 3.8,
    storeys: 3,
    out: towards(-0.95, -0.25),
  },
  // Bankgasse 9
  {
    at: [-95.7, 148.6],
    radius: 1.5,
    sides: 8,
    bottom: 8.4,
    top: 18.4,
    body: 0xf1efe9,
    trim: 0xa9a89f,
    sash: 0xa59d84,
    roof: 'onion',
    roofColor: 0x4f5458,
    roofHeight: 3.8,
    storeys: 3,
    out: towards(-0.5, 0.86),
  },
  // Haus zur Waage
  {
    at: [-165, 58.5],
    radius: 3.1,
    sides: 8,
    bottom: 6.4,
    top: 22.8,
    body: 0xc4ac90,
    trim: 0xb09678,
    roof: 'lantern',
    roofColor: 0x7fa48e,
    roofHeight: 9.5,
    storeys: 4,
    out: towards(-0.5, 0.86),
    windowWidth: 1.1,
  },
];

/** The corner towers of the western lanes, with the onion roof at the corner by the Multertor */
export function drawCornerTowers(batch: CityBatch, bodies: TowerBodies): void {
  for (const tower of TOWERS) drawCornerTower(batch, bodies, tower);
  const corner = new LatheGeometry(
    TOWER_ROOFS.onion.map(([share, rise]) => new Vector2(share * 2.5, rise * 6)),
    12,
  );
  bodies.add(corner, [-191.6, 28.7, 97.9], 0x4a5154); // Corner at the Multertor
}
