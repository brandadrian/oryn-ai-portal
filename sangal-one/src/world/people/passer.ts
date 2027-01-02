import {
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type BufferGeometry,
  type Object3D,
} from 'three';
import type { PasserLook } from '../../domain/people/passer-look';
import type { PasserShapes } from './passer-shapes';
import type { PasserLimbs } from './passer-pose';

export interface PasserFigure {
  group: Group;
  limbs: (PasserLimbs & { hip: Group; knee: Group; arm: Group })[];
}

const DARK = 0x242b3b;
const SHOE_SOLE = 0xb6b5b2;

type Triple = [number, number, number];
/** One material for each colour. The crowd batch reads the colour from it, and hundreds of people share few. */
const paints = new Map<number, MeshStandardMaterial>();

function paintOf(color: number): MeshStandardMaterial {
  const known = paints.get(color);
  if (known) return known;
  const paint = new MeshStandardMaterial({ map: null, color, side: DoubleSide });
  paints.set(color, paint);
  return paint;
}

/** Adds a scaled ball-like piece to a parent */
type PieceMaker = (parent: Group, at: Triple, size: Triple, color: number, shape?: BufferGeometry) => Mesh;

function pieceMaker(shapes: PasserShapes): PieceMaker {
  return (parent, at, size, color, shape = shapes.body) => {
    const mesh = new Mesh(shape, paintOf(color));
    mesh.position.set(...at);
    parent.add(mesh);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.scale.set(...size);
    return mesh;
  };
}

function addHead(shapes: PasserShapes, piece: PieceMaker, group: Group, look: PasserLook): void {
  const { hair, skin, style } = look;
  const add = (at: Triple, size: Triple, color: number) => piece(group, at, size, color);
  piece(group, [0, 1.59, 0.017], [0.202, 0.286, 0.221], skin, shapes.round);
  const face = new Mesh(shapes.faces[style], shapes.portrait);
  face.position.set(0, 1.59, 0.018);
  group.add(face);
  face.castShadow = face.receiveShadow = true;
  // Just over the head, so that it does not stand off like a mask
  face.scale.set(0.204, 0.288, 0.223);
  face.castShadow = false;
  face.userData.detail = true;
  add([0, 1.698, -0.005], [0.224, 0.128, 0.245], hair);
  add([0, 1.632, -0.052], [0.221, 0.197, 0.173], hair);
  if (style % 2) add([0, 1.566, -0.106], [0.226, 0.32, 0.153], hair);
  if (style === 1) add([0, 1.62, -0.186], [0.119, 0.175, 0.142], hair);
  for (const side of [-1, 1]) add([side * 0.1, 1.572, 0.012], [0.035, 0.067, 0.04], skin);
  add([0, 1.45, 0], [0.147, 0.21, 0.16], skin);
}

function addExtras(piece: PieceMaker, group: Group, look: PasserLook): void {
  const add = (at: Triple, size: Triple, color: number) => piece(group, at, size, color);
  if (look.hasBackpack) {
    add([0, 1.147, -0.213], [0.351, 0.504, 0.235], 0x383434);
    add([0, 1.083, -0.292], [0.301, 0.279, 0.131], 0x5e554f);
    for (const side of [-1, 1]) add([side * 0.144, 1.242, 0.09], [0.06, 0.422, 0.06], 0x3a3334);
  }
  if (look.hasCap) add([0, 1.681, 0.129], [0.225, 0.022, 0.176], DARK);
  if (look.hasGlasses) {
    for (const side of [-1, 1]) add([0.05 * side, 1.613, 0.126], [0.093, 0.058, 0.023], 0x1f2328);
    add([0, 1.62, 0.134], [0.047, 0.012, 0.012], 0x29292a);
  }
}

function addSide(
  shapes: PasserShapes,
  piece: PieceMaker,
  group: Group,
  look: PasserLook,
  side: number,
): PasserFigure['limbs'][number] {
  const { coat, pants, skin, hasShorts, hasGlasses } = look;
  const hip = new Group();
  const arm = new Group();
  const knee = new Group();
  group.add(arm, hip);
  hip.add(knee);
  hip.position.set(side * 0.103, 0.9, 0);
  arm.position.set(side * 0.212, 1.376, 0);
  knee.position.y = -0.42;
  const legColor = hasShorts ? skin : pants;
  piece(hip, [0, -0.195, 0], [0.2, 0.46, 0.222], pants, shapes.trousers);
  piece(knee, [0, -0.19, 0], [0.15, 0.438, 0.157], legColor, shapes.trousers);
  piece(hip, [0, -0.42, 0], [0.154, 0.156, 0.155], legColor);
  piece(knee, [0, -0.39, 0.055], [0.142, 0.134, 0.28], hasGlasses ? 0xf7efe3 : 0x302d27);
  piece(knee, [0, -0.44, 0.055], [0.145, 0.043, 0.295], SHOE_SOLE);
  piece(arm, [0, -0.108, 0], [0.117, 0.268, 0.175], coat, shapes.sleeves);
  piece(arm, [0, -0.026, 0], [0.124, 0.138, 0.16], coat, shapes.round);
  piece(arm, [0, -0.392, 0], [0.105, 0.36, 0.117], skin, shapes.trousers);
  piece(arm, [0, -0.598, 0.025], [0.09, 0.163, 0.119], skin);
  return { hip, knee, arm, s: side };
}

/** Builds a passer-by standing at the origin, without the soft shadow and not yet in the scene. */
export function createPasser(shapes: PasserShapes, look: PasserLook): PasserFigure {
  const group = new Group();
  const piece = pieceMaker(shapes);
  const shirt = piece(group, [0, 0, 0], [look.style % 2 ? 1.06 : 1.1, 1, 0.84], look.coat);
  shirt.geometry = shapes.shirt;
  piece(group, [0, 0.887, 0], [0.32, 0.226, 0.235], look.pants);
  addHead(shapes, piece, group, look);
  addExtras(piece, group, look);
  const limbs = [-1, 1].map((side) => addSide(shapes, piece, group, look, side));
  return { group, limbs };
}

const shadowPlanes = new Map<string, PlaneGeometry>();

function shadowPlane(width: number, depth: number): PlaneGeometry {
  const key = `${width} ${depth}`;
  let plane = shadowPlanes.get(key);
  if (!plane) shadowPlanes.set(key, (plane = new PlaneGeometry(width, depth)));
  return plane;
}

/** The soft round shadow under a person or a car. */
export function addBlobShadow(shapes: PasserShapes, parent: Object3D, width: number, depth: number): void {
  const mesh = new Mesh(shadowPlane(width, depth), shapes.blob);
  mesh.position.set(0, 0.052, 0);
  parent.add(mesh);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.rotation.x = -Math.PI / 2;
  mesh.castShadow = false;
}
