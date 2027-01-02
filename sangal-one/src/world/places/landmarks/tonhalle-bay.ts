import { PlaceWall } from '../place-kit/place-wall';
import { Facade } from './facade';
import type { CitySite } from './site';
import { CREAM, drawRing, LIGHT, SHADE } from './tonhalle-kit';

const CENTRE = { x: 224.3, z: -342.7 };
const GROUND = -4.6;
const IRON = 0x2c3133;

/** A narrow wall on the arc around the centre, facing outwards */
function axis(site: CitySite, degrees: number, radius: number, length?: number): Facade {
  const angle = (degrees * Math.PI) / 180;
  const x = CENTRE.x + radius * Math.sin(angle);
  const z = CENTRE.z - radius * Math.cos(angle);
  const across = Math.cos(angle) * 0.5;
  const along = Math.sin(angle) * 0.5;
  const wall = new PlaceWall({
    from: { x: x + across, z: z + along },
    to: { x: x - across, z: z - along },
    base: GROUND,
    eave: 10.2,
  });
  return new Facade(wall, site, length === undefined ? {} : { length });
}

/** Skin and cornices in narrow fields */
function drawSkin(site: CitySite): void {
  const { rustication, plaster } = site.materials;
  for (let degrees = 110; degrees < 172; degrees += 6.2) {
    const facade = axis(site, degrees + 3.1, 13.05, 1.44);
    facade.skin([GROUND, -0.5], { material: rustication, color: 0xf4ecdc, out: 0.06, across: 2.6, up: 1.3 });
    facade.skin([-0.5, 9.6], { material: plaster, color: CREAM });
    for (const [y, height, depth, color] of [
      [GROUND + 0.4, 0.8, 0.5, SHADE],
      [-0.4, 0.45, 0.6, CREAM],
      [7.2, 0.35, 0.5, SHADE],
      [7.9, 0.6, 1, CREAM],
      [9.6, 0.3, 0.4, SHADE],
    ] as const)
      facade.put('part', [0, y, depth / 2], [1.56, height, depth], color);
    facade.put('part', [0, 8.9, 0.1], [0.9, 1.1, 0.15], LIGHT);
  }
}

/** Arched window, door, canopy of glass and iron and the steps */
function drawEntrance(facade: Facade): void {
  drawRing(facade, [0, 3.4], [2.9, 6.2], true);
  facade.put('tor', [0, GROUND + 2, 0.16], [2, 1.9, 1], 0xa88a6a);
  facade.put('rund', [0, GROUND + 2, 0.05], [2, 1.9, 2.2], SHADE);
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.36;
    facade.put(
      'part',
      [Math.sin(angle) * 1.9, GROUND + 3.9 + Math.cos(angle) * 0.7, 1.2],
      [0.75, 0.05, 2.3],
      0x8fa3a8,
      -angle * 0.7,
    );
  }
  for (const side of [-1, 1]) facade.put('part', [side * 1.9, GROUND + 3.9, 1.2], [0.07, 0.07, 2.3], IRON);
  for (let i = 0; i < 5; i++)
    facade.put(
      'part',
      [0, GROUND + 0.1 + i * 0.17 - 0.3, 2.6 - i * 0.35],
      [4.4 - i * 0.25, 0.2, 3 - i * 0.4],
      0xbdb6a6,
    );
}

/** Crowning round gable with its curved coping */
function drawRoundGable(site: CitySite, facade: Facade): void {
  const steps = 14;
  const point = (i: number): [number, number] => {
    const angle = (Math.PI * i) / steps;
    return [-3.9 * Math.cos(angle), 8.1 + 4.7 * Math.sin(angle)];
  };
  const up = 8 - facade.base;
  for (let i = 0; i < steps; i++) {
    const [x0, y0] = point(i);
    const [x1, y1] = point(i + 1);
    site.faces.quad(site.materials.plaster, CREAM, [
      facade.at(x0, up, 0.1),
      facade.at(x1, up, 0.1),
      facade.at(x1, y1 - facade.base, 0.1),
      facade.at(x0, y0 - facade.base, 0.1),
    ]);
    const length = Math.hypot(x1 - x0, y1 - y0);
    const tilt = Math.atan2(y1 - y0, x1 - x0);
    facade.put('part', [(x0 + x1) / 2, (y0 + y1) / 2, 0.3], [length + 0.14, 0.5, 1], SHADE, tilt);
  }
}

/** Gable with oval window and the name */
function drawCrown(site: CitySite): void {
  const facade = axis(site, 141, 13.3);
  drawRoundGable(site, facade);
  facade.put('auge', [0, 10.3, 0.2], [2.6, 1.7, 1], 0xb9c8d0);
  facade.put('augenring', [0, 10.3, 0.14], [2.6, 1.7, 2.6], SHADE);
  for (const side of [-1, 1])
    for (const y of [9, 9.8]) facade.put('kugel', [side * 2.5, y, 0.25], [1, 0.8, 0.5], LIGHT);
  facade.put('kugel', [0, 12.2, 0.5], [1.2, 1, 0.6], LIGHT);
  const { base } = facade;
  site.faces.quad(site.materials.tonhalle, 0xffffff, [
    facade.at(-2, 8.25 - base, 0.5),
    facade.at(2, 8.25 - base, 0.5),
    facade.at(2, 8.95 - base, 0.5),
    facade.at(-2, 8.95 - base, 0.5),
  ]);
}

/** Round entrance bay: three axes on an arc of radius 13 */
export function drawRotunda(site: CitySite): void {
  drawSkin(site);
  for (const degrees of [120, 141, 162]) drawEntrance(axis(site, degrees, 13.12));
  for (const degrees of [110.5, 130.5, 151.5, 171.5]) {
    const facade = axis(site, degrees, 13.05);
    facade.put('part', [0, 3.5, 0.25], [0.75, 7.4, 0.5], SHADE);
    facade.put('part', [0, 6.8, 0.35], [1, 0.7, 0.7], CREAM);
    facade.put('kugel', [0, 8.4, 0.5], [0.9, 0.7, 0.4], LIGHT);
  }
  drawCrown(site);
}
