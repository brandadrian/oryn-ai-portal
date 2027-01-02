import {
  BufferGeometry,
  CircleGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
  Path,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  type Texture,
} from 'three';
import type { Random } from '../../../../shared/random';
import type { BuildingKit } from '../../../building-kit/building-kit';
import { createArch, createArchHole } from '../../../building-kit/part-shapes';
import { paintTexture, type Context, type Fill } from '../../../rendering/canvas-texture';
import type { AbbeyMaterials } from './sculptor';

const surfaceFor = (
  map: Texture | null,
  more: { roughness?: number; metalness?: number } = {},
): MeshStandardMaterial =>
  new MeshStandardMaterial({ map, vertexColors: true, side: DoubleSide, roughness: 0.9, ...more });

/** Stone, plaster and sheet metal for the shaped faces, with a colour per corner */
export function createAbbeyMaterials(kit: BuildingKit, random: Random): AbbeyMaterials {
  const stone = surfaceFor(kit.plasters.get(18, true));
  const plaster = surfaceFor(kit.plasters.get(14, false));
  const sheetPicture = paintTexture(128, 64, (_context, fill) => {
    fill(0, 0, 128, 64, '#e6ebe6');
    for (let i = 0; i < 60; i++)
      fill(
        random() * 128,
        random() * 64,
        1 + random() * 3,
        8 + random() * 30,
        random() < 0.5 ? '#ffffff44' : '#5a6a6030',
      );
    for (let i = 0; i < 4; i++) {
      fill(i * 32, 0, 3, 64, '#6d7a72');
      fill(i * 32 + 3, 0, 2, 64, '#ffffff88');
    }
  });
  const sheet = surfaceFor(sheetPicture, { roughness: 0.6 });
  const goldSheet = surfaceFor(null, { roughness: 0.35, metalness: 0.35 });
  return { stone, plaster, sheet, goldSheet };
}

/** Flat window shape whose picture fills its width and height */
function createWindowShape(shape: Shape, width: number, height: number): ShapeGeometry {
  const geometry = new ShapeGeometry(shape, 8);
  const { position, uv } = geometry.attributes;
  if (position && uv)
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  return geometry;
}

/** Pointed arch, width and height in metres */
function drawPointed<Line extends Path>(width: number, height: number, line: Line): Line {
  const y = height / 2 - width * 0.866;
  line.moveTo(-width / 2, -height / 2);
  line.lineTo(width / 2, -height / 2);
  line.lineTo(width / 2, y);
  line.absarc(-width / 2, y, width, 0, Math.PI / 3, false);
  line.absarc(width / 2, y, width, (Math.PI * 2) / 3, Math.PI, false);
  line.lineTo(-width / 2, -height / 2);
  return line;
}

/** Frame with only its front, its reveal and its outer edge */
function createFrame(outer: Path, hole: Path, depth: number, steps = 4): BufferGeometry {
  const [outside, inside] = [outer.getPoints(steps), hole.getPoints(steps)];
  const corners: number[] = [];
  const quad = (...points: (readonly number[])[]): void => {
    const [first = [], second = [], third = [], fourth = []] = points;
    corners.push(...first, ...second, ...third, ...first, ...third, ...fourth);
  };
  for (let i = 1; i < outside.length; i++) {
    const [outerA, outerB, innerB, innerA] = [outside[i - 1], outside[i], inside[i], inside[i - 1]].map(
      (point) => [point?.x ?? 0, point?.y ?? 0],
    );
    if (!outerA || !outerB || !innerB || !innerA) continue;
    quad([...outerA, depth], [...outerB, depth], [...innerB, depth], [...innerA, depth]);
    quad([...outerA, 0], [...outerB, 0], [...outerB, depth], [...outerA, depth]);
    quad([...innerA, depth], [...innerB, depth], [...innerB, 0], [...innerA, 0]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
  geometry.computeVertexNormals();
  return geometry;
}

type Tracery = (context: Context, fill: Fill, width: number, height: number) => void;

function createLeadGlass(width: number, height: number, paint: Tracery): MeshStandardMaterial {
  const map = paintTexture(width, height, (context, fill) => {
    const light = context.createLinearGradient(0, 0, width * 0.4, height);
    light.addColorStop(0, '#62788a');
    light.addColorStop(0.45, '#33434f');
    light.addColorStop(1, '#1f2a33');
    fill(0, 0, width, height, light);
    paint(context, fill, width, height);
  });
  return new MeshStandardMaterial({ roughness: 0.4, map });
}

/** Tall window of the nave: small panes with lead */
const paintSmallPanes: Tracery = (_context, fill) => {
  for (let x = 0; x <= 96; x += 16) fill(x - 1, 0, 2.5, 512, '#9aa3a6');
  for (let y = 0; y < 512; y += 22) fill(0, y, 96, 2, '#9aa3a6');
  for (let y = 0; y < 512; y += 88) fill(0, y, 96, 5, '#767d80');
};

export { createLeadGlass, createFrame, createWindowShape, drawPointed, paintSmallPanes, surfaceFor };
export const createArchShape = createArch;
export const createArchPath = (width: number, height: number): Path => createArchHole(width, height);
export const createCircle = (radius: number, segments: number): CircleGeometry =>
  new CircleGeometry(radius, segments);
export const createEyeRing = (): TorusGeometry => new TorusGeometry(0.55, 0.09, 3, 16);

/** Lintel: half a ring */
export function createLintel(): ExtrudeGeometry {
  const shape = new Shape();
  shape.absarc(0, 0, 0.62, 0, Math.PI, false);
  shape.absarc(0, 0, 0.5, Math.PI, 0, true);
  return new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false, curveSegments: 12 });
}
