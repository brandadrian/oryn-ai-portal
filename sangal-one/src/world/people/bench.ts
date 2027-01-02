// Things of the people at busy places: the bench to sit on, the glass to hold
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const WOOD = 0x8a5a34;
const IRON = 0x33363b;

/** One piece of the bench, already in its place and colour */
function part(
  [width, height, depth]: [number, number, number],
  [x, y, z]: [number, number, number],
  color: number,
): BufferGeometry {
  const box = new BoxGeometry(width, height, depth).translate(x, y, z);
  const { r, g, b } = new Color(color);
  const corners = box.getAttribute('position').count;
  box.setAttribute(
    'color',
    new Float32BufferAttribute(Array.from({ length: corners }, () => [r, g, b]).flat(), 3),
  );
  return box;
}

const shape = mergeGeometries([
  part([1.7, 0.07, 0.42], [0, 0.44, -0.04], WOOD),
  part([1.7, 0.34, 0.05], [0, 0.72, -0.25], WOOD),
  ...[-0.72, 0.72].map((side) => part([0.07, 0.42, 0.36], [side, 0.21, -0.04], IRON)),
]);
const paint = new MeshStandardMaterial({ vertexColors: true });

/** Stands at the origin with the sitter looking to +z. One mesh, so one bench is one draw call. */
export function createBench(): Mesh {
  const bench = new Mesh(shape, paint);
  bench.receiveShadow = true;
  return bench;
}

/** What is in a glass: the colour of the drink and of its upper edge */
interface Drink {
  color: number;
  top: number;
}

const BEER: Drink = { color: 0xd98a1c, top: 0xf7efdc };
const SPRITZ: Drink = { color: 0xe2552b, top: 0xe9774a };

/** One round piece of a glass with its own colour and transparency */
function round(
  [top, bottom, height]: [number, number, number],
  y: number,
  [color, opacity]: [number, number],
  isOpen = false,
): BufferGeometry {
  const piece = new CylinderGeometry(top, bottom, height, 12, 1, isOpen).translate(0, y, 0);
  const { r, g, b } = new Color(color);
  const corners = piece.getAttribute('position').count;
  piece.setAttribute(
    'color',
    new Float32BufferAttribute(Array.from({ length: corners }, () => [r, g, b, opacity]).flat(), 4),
  );
  return piece;
}

/** The drink comes first, so that the clear glass in front of it lets it show */
const fill = ({ color, top }: Drink) =>
  mergeGeometries([
    round([0.033, 0.028, 0.088], -0.016, [color, 0.82]),
    round([0.0335, 0.033, 0.014], 0.035, [top, 0.95]),
    round([0.03, 0.029, 0.01], -0.065, [0xe6f1f5, 0.5]),
    round([0.038, 0.031, 0.14], 0, [0xe6f1f5, 0.28], true),
  ]);

const glasses = [fill(BEER), fill(SPRITZ)];
const clear = new MeshStandardMaterial({
  vertexColors: true,
  transparent: true,
  roughness: 0.08,
  side: DoubleSide,
});

/** The same glass for a guest who sits at a table and is about to drink. */
export function createSeatedGlass(number: number): Mesh {
  const held = createGlass(number);
  held.position.set(0.21, 1.2, 0.58);
  return held;
}

/** In the right hand of a person who stands at the origin and looks to +z. Every other one holds a beer. */
export function createGlass(number: number): Mesh {
  const held = new Mesh(glasses[number % glasses.length], clear);
  held.position.set(0.21, 0.94, 0.4);
  // It stays when the figure gets a skeleton
  held.userData.isHeld = true;
  return held;
}
