import type { Position } from '../../../../shared/geometry';
import { drawPicture } from '../../../building-kit/picture-area';
import type { MultergasseContent } from '../../../../content/schemas/multergasse';
import { METAL, STEEL, type MultergasseSite } from './site';

type NameSign = MultergasseContent['nameSigns'][number];
type Segment = [start: readonly [number, number], end: readonly [number, number]];
const LETTERS_PER_HEIGHT = 6.6;
const OFFSET_M = 0.02;

function nearestSegment({ axis }: MultergasseContent, centreX: number, centreZ: number): Segment {
  const middleDistance = ([[x1, z1], [x2, z2]]: Segment) =>
    Math.hypot((x1 + x2) / 2 - centreX, (z1 + z2) / 2 - centreZ);
  const segments = axis.slice(1).map((end, index): Segment => [axis[index] ?? end, end]);
  const nearest = segments.sort((first, second) => middleDistance(first) - middleDistance(second))[0];
  if (!nearest) throw new Error('The Multergasse has no axis');
  return nearest;
}

/** The name of the street in big letters on a bar between the houses */
export function drawNameSign(
  site: MultergasseSite,
  { x: centreX, z: centreZ, height, letterHeight }: NameSign,
): void {
  const { batch, sheet } = site;
  const [[startX, startZ], [endX, endZ]] = nearestSegment(site.street, centreX, centreZ);
  const direction = Math.atan2(endX - startX, endZ - startZ);
  const width = letterHeight * LETTERS_PER_HEIGHT;
  const level = site.tools.groundAt(centreX, centreZ) + height;
  const acrossX = Math.cos(direction);
  const acrossZ = -Math.sin(direction);
  const area = sheet.addText({
    text: 'MULTERGASSE',
    color: null,
    textColor: '#4b4d4a',
    font: 'sans',
    width,
    height: letterHeight,
  });
  const corner = (side: number, y: number): Position => [
    centreX + (acrossX * side * width) / 2,
    level + y,
    centreZ + (acrossZ * side * width) / 2,
  ];
  const material = site.letterMaterial;
  for (const side of [-1, 1]) {
    const shift = ([cornerX, y, cornerZ]: Position): Position => [
      cornerX + Math.sin(direction) * OFFSET_M * side,
      y,
      cornerZ + Math.cos(direction) * OFFSET_M * side,
    ];
    const corners = [
      corner(-side, 0),
      corner(side, 0),
      corner(side, letterHeight),
      corner(-side, letterHeight),
    ];
    const [first, second, third, fourth] = corners.map(shift);
    if (first && second && third && fourth)
      drawPicture(batch, { material, area }, [first, second, third, fourth]);
  }
  batch.part(
    'part',
    [centreX, level + letterHeight + 0.05, centreZ],
    [width + 0.5, 0.1, 0.1],
    [direction, 0],
    STEEL,
  );
  batch.part(
    'part',
    [centreX, level + letterHeight + 0.1, centreZ],
    [14, 0.025, 0.025],
    [direction, 0],
    METAL,
  );
}
