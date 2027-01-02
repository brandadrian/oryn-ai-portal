import type { LandmarksContent } from '../../../content/schemas/landmarks';
import { hexNumber } from '../place-kit/house-looks';
import type { Facade } from './facade';
import { facadesOf, type Site } from './site';

type Block = LandmarksContent['hospital'][number];
type Ward = Block['houses'][number];

const ROOF_M = 0.9;

interface Look {
  color: number;
  floorM: number;
  parapetM: number;
  windowM: number;
  depthM: number;
  hasCorners: boolean;
}

const lookOf = ({
  color,
  floorM = 3.5,
  parapetM = 1.35,
  windowM = 1.9,
  depthM = 0.3,
  hasCorners = true,
}: Ward): Look => ({
  color: color ? hexNumber(color) : 0xf0eee6,
  floorM,
  parapetM,
  windowM,
  depthM,
  hasCorners,
});

function drawStoreys(facade: Facade, site: Site, { color, floorM, parapetM, windowM, depthM }: Look): void {
  const { length, base, eave } = facade;
  const { plaster, glass } = site.materials;
  const count = Math.max(1, Math.round((eave - base) / floorM));
  const storey = (eave - base) / count;
  for (let i = 0; i < count; i++) {
    const low = base + i * storey;
    facade.skin([low, low + parapetM], { material: plaster, color, out: depthM, across: 6 });
    facade.put('part', [0, low + parapetM, depthM / 2], [length + depthM * 2, 0.06, depthM], 0xb9bab4);
    facade.skin([low + parapetM, low + storey], {
      material: glass,
      color: 0xffffff,
      out: 0.07,
      across: windowM,
      up: storey - parapetM,
    });
  }
}

/** Tower block with bright parapet bands */
function drawWall(facade: Facade, site: Site, look: Look): void {
  const { length, base, eave } = facade;
  const { color, depthM } = look;
  const { plaster } = site.materials;
  const height = eave - base;
  if (length < 1.2 || height < 1) return;
  if (length < 2.6) {
    facade.skin([base, eave], { material: plaster, color });
    return;
  }
  drawStoreys(facade, site, look);
  const y = (base + eave) / 2;
  if (length > 6)
    facade.row(7.6, (middle, index, width) => {
      if (index)
        facade.put('part', [middle - width / 2, y, depthM / 2], [0.35, height, depthM + 0.14], 0xdad8d0);
    });
  if (look.hasCorners)
    for (const side of [-1, 1])
      facade.put(
        'part',
        [side * (length / 2 - 0.3), y, depthM / 2 + 0.02],
        [0.7, height, depthM + 0.06],
        color,
      );
  facade.skin([eave - 0.1, eave + ROOF_M], { material: plaster, color, out: depthM + 0.06, across: 6 });
  facade.put(
    'part',
    [0, eave + ROOF_M, depthM / 2],
    [length + depthM * 2 + 0.1, 0.1, depthM + 0.5],
    0x8f918d,
  );
}

/** Blue sign with a white cross high up on the tower */
function drawCross(site: Site, house: string): void {
  const facade = facadesOf(site, house).find((one) => one.length > 15 && one.eave > 60 && one.base < 0);
  if (!facade) return;
  const up = 62.2 - facade.base;
  facade.add('part', [0, up, 0.5], [3.6, 3.6, 0.2], 0x2a5f8f);
  facade.add('part', [0, up, 0.62], [2.4, 0.75, 0.12], 0xffffff);
  facade.add('part', [0, up, 0.62], [0.75, 2.4, 0.12], 0xffffff);
}

/** Name over the entrance with its canopy */
function drawEntrance(site: Site, house: string): void {
  const facade = facadesOf(site, house).find((one) => one.length > 28 && one.base < -11);
  if (!facade) return;
  const up = -10.2 - facade.base;
  site.faces.quad(site.materials.hospital, 0xffffff, [
    facade.at(-9, up + 2.2, 0.5),
    facade.at(9, up + 2.2, 0.5),
    facade.at(9, up + 4.4, 0.5),
    facade.at(-9, up + 4.4, 0.5),
  ]);
  facade.add('part', [0, up + 1.7, 2.4], [12, 0.3, 4.8], 0xf3f2ee);
  for (const middle of [-5, 5]) facade.add('part', [middle, up - 0.1, 4.2], [0.3, 3.6, 0.3], 0xc9ccca);
}

/** Cantonal hospital: the buildings of one tile */
export function drawHospital(site: Site, { houses, cross, entrance }: Block): void {
  for (const ward of houses) {
    const look = lookOf(ward);
    for (const facade of facadesOf(site, ward.house)) drawWall(facade, site, look);
  }
  if (cross) drawCross(site, cross);
  if (entrance) drawEntrance(site, entrance);
}
