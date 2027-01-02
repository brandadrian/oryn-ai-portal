import type { Material } from 'three';
import type { ExhibitionHallContent } from '../../../content/schemas/landmarks';
import { hexNumber } from '../place-kit/house-looks';
import type { Facade } from './facade';
import { facadesOf, type Site } from './site';

type Span = readonly [from: number, to: number];
type Colors = Record<keyof ExhibitionHallContent['colors'], number>;

const PARAPET_M = 0.8;
const RING_OUT_M = 0.45;
const PIER_OUT_M = 0.7;
const JOINT = 0x8b8982;
const FRAME = 0x22262a;
const SOLAR = 0x56617a;
const SOLAR_PICTURE_M = 6.6;
const ROOF_LIFT_M = 0.12;

const readColors = ({ pier, panel, ring, roof, strip, edge }: ExhibitionHallContent['colors']): Colors => ({
  pier: hexNumber(pier),
  panel: hexNumber(panel),
  ring: hexNumber(ring),
  roof: hexNumber(roof),
  strip: hexNumber(strip),
  edge: hexNumber(edge),
});

const startsAt = ({ wall }: Facade, [x, z]: Span): boolean =>
  Math.hypot(wall.from.x - x, wall.from.z - z) < 1;

/** Base of heavy dark piers. Between them glass at the foyer, closed panels elsewhere. */
function drawBase(
  facade: Facade,
  site: Site,
  { bayM, pierM, baseM }: ExhibitionHallContent,
  colors: Colors,
  isGlazed: boolean,
): void {
  const { length, base } = facade;
  const { glass, concrete } = site.materials;
  const filling = isGlazed
    ? { material: glass, color: 0xffffff, across: 2.4, up: baseM }
    : { material: concrete, color: colors.panel, across: 5 };
  facade.skin([base, base + baseM], { ...filling, out: 0.08 });
  facade.row(bayM, (middle, index, width) => {
    facade.add('part', [middle - width / 2, baseM / 2, PIER_OUT_M], [pierM, baseM, PIER_OUT_M], colors.pier);
    if (isGlazed && index % 3 === 1) drawDoors(facade, middle);
  });
  facade.add('part', [length / 2, baseM / 2, PIER_OUT_M], [pierM, baseM, PIER_OUT_M], colors.pier);
}

function drawDoors(facade: Facade, middle: number): void {
  for (const side of [-1.8, 0, 1.8]) facade.add('part', [middle + side, 1.3, 0.2], [0.1, 2.6, 0.14], FRAME);
  facade.add('part', [middle, 2.65, 0.2], [3.7, 0.12, 0.14], FRAME);
}

/** Load-bearing ring of concrete with the joints of its elements */
function drawRing(facade: Facade, site: Site, { bayM, baseM }: ExhibitionHallContent, ring: number): void {
  const { length, base, eave } = facade;
  const [low, high] = [base + baseM, eave + PARAPET_M];
  facade.skin([low, high], { material: site.materials.concrete, color: ring, out: RING_OUT_M, across: 5 });
  facade.put('part', [0, low, RING_OUT_M], [length + RING_OUT_M * 2, 0.18, RING_OUT_M], JOINT);
  facade.put('part', [0, high, RING_OUT_M + 0.05], [length + RING_OUT_M * 2 + 0.1, 0.16, 1], JOINT);
  facade.row(bayM, (middle, index, width) => {
    if (index)
      facade.put(
        'part',
        [middle - width / 2, (low + high) / 2, RING_OUT_M + 0.02],
        [0.07, high - low, 0.04],
        JOINT,
      );
  });
}

/** Name in plain letters on the ring */
function drawName(facade: Facade, site: Site, baseM: number): void {
  const [half, low, high] = [12, baseM + 2.6, baseM + 5.6];
  const out = RING_OUT_M + 0.05;
  site.materials.names.draw(site.faces, 'exhibitionHall', [
    facade.at(-half, low, out),
    facade.at(half, low, out),
    facade.at(half, high, out),
    facade.at(-half, high, out),
  ]);
}

/** Flat fields on the roof, `behind` the wall of the foyer */
function drawRoof(foyer: Facade, site: Site, { roof }: ExhibitionHallContent, colors: Colors): void {
  const { plaster, glass, slabs } = site.materials;
  const top = foyer.eave - foyer.base + ROOF_LIFT_M;
  const half = foyer.length / 2 - 1;
  const field = (material: Material, color: number, along: Span, behind: Span, pictureM = 0): void => {
    const [left, right] = along;
    const [near, far] = behind;
    const across = pictureM ? (right - left) / pictureM : 1;
    const up = pictureM ? (far - near) / pictureM : 1;
    site.faces.quad(
      material,
      color,
      [
        foyer.at(left, top, -near),
        foyer.at(right, top, -near),
        foyer.at(right, top, -far),
        foyer.at(left, top, -far),
      ],
      [
        [0, 0],
        [across, 0],
        [across, up],
        [0, up],
      ],
    );
  };
  for (const edge of roof.edges) field(glass, colors.edge, [-half, half], edge, 4);
  field(plaster, colors.strip, [-half, half], roof.strip, 4);
  drawUnits(foyer, roof.units, top);
  const [start, end] = roof.solarAlong;
  const step = (end - start) / roof.solarFields;
  for (let i = 0; i < roof.solarFields; i++) {
    const left = start + i * step - foyer.length / 2;
    for (const row of roof.solarRows) field(slabs, SOLAR, [left, left + step - 1.2], row, SOLAR_PICTURE_M);
  }
}

/** Ventilation between the foyer and the hall */
function drawUnits(foyer: Facade, [near, far]: Span, top: number): void {
  foyer.row(
    11,
    (middle) => {
      foyer.add('part', [middle, top + 0.9, -near], [6.5, 1.8, far - near], 0xc3c7c9);
      foyer.add('part', [middle + 4.4, top + 0.5, -near - 1], [1.6, 1, 2.4], 0x9aa0a3);
    },
    8,
  );
}

/** Hall of 2024 over the motorway: dark piers, a ring of concrete and a flat roof with solar panels */
export function drawExhibitionHall(site: Site, hall: ExhibitionHallContent): void {
  const colors = readColors(hall.colors);
  for (const facade of facadesOf(site, hall.house)) {
    const isFoyer = startsAt(facade, hall.foyerFrom);
    const hasName = hall.signsFrom.some((start) => startsAt(facade, start));
    drawBase(facade, site, hall, colors, isFoyer || hasName);
    drawRing(facade, site, hall, colors.ring);
    if (hasName) drawName(facade, site, hall.baseM);
    if (isFoyer) drawRoof(facade, site, hall, colors);
  }
}
