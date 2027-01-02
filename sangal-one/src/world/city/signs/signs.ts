// Draws posts for walkers, bridges of signs over the lanes and name plates: one mesh for the metal of all of
// them and one for their faces
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SignsContent } from '../../../content/schemas/signs';
import { nearestWall, towards } from '../../../domain/city/signs';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { Plate } from '../../../domain/city/street-plates';
import { drawFaces, type Face, type Picture } from './atlas';
import { lanePanel, namePlate, notePlate, signals, walkerBoard } from './pictures';

export type SignTools = Pick<PlaceTools, 'groundAt' | 'addObstacle'> & {
  isHouse: (x: number, z: number) => boolean;
};

const BOARD = { length: 1.3, height: 0.19, gap: 0.22, top: 3.05, from: 0.06, out: 0.012 };
const PANEL = { width: 3.4, height: 2.1, gap: 0.12, bottom: 5.2, signals: 0.62 };
const PLATE = { height: 0.34, up: 3.2, perPixel: 0.34 / 108 };
const POST_RADIUS = 0.06;

interface Parts {
  metal: BufferGeometry[];
  faces: Face[];
}

const mast = (x: number, y: number, z: number, height: number, radius: number): BufferGeometry =>
  new CylinderGeometry(radius, radius, height, 10).translate(x, y + height / 2, z);

function addPost(parts: Parts, { at, boards }: SignsContent['posts'][number], tools: SignTools): void {
  const [x, z] = at;
  const y = tools.groundAt(x, z);
  parts.metal.push(mast(x, y, z, BOARD.top + 0.2, POST_RADIUS));
  boards.forEach(({ to, via }, i) => {
    const [dx, dz] = towards(at, via);
    const along = BOARD.from + BOARD.length / 2;
    const up = y + BOARD.top - i * BOARD.gap;
    // Both sides: the text is readable, and the tip points the same way
    for (const side of [1, -1]) {
      const [nx, nz] = [-dz * side, dx * side];
      parts.faces.push({
        centre: [x + dx * along + nx * BOARD.out, up, z + dz * along + nz * BOARD.out],
        right: [dx * side, dz * side],
        size: [BOARD.length, BOARD.height],
        picture: walkerBoard(to, side < 0),
      });
    }
  });
  tools.addObstacle({ x, z }, 0.2);
}

function addGantry(parts: Parts, gantry: SignsContent['gantries'][number], tools: SignTools): void {
  const { at, panels } = gantry;
  const [x, z] = at;
  const [hx, hz] = towards([0, 0], gantry.heading);
  // Right of who drives towards the bridge
  const [rx, rz] = [-hz, hx];
  const y = tools.groundAt(x, z);
  const span = panels.length * (PANEL.width + PANEL.gap);
  const top = PANEL.bottom + PANEL.height;
  const dark = signals();
  for (const side of [-1, 1]) {
    const [px, pz] = [x + rx * side * (span / 2 + 0.5), z + rz * side * (span / 2 + 0.5)];
    parts.metal.push(mast(px, tools.groundAt(px, pz), pz, top + 0.3, 0.16));
    tools.addObstacle({ x: px, z: pz }, 0.2);
  }
  parts.metal.push(
    new BoxGeometry(span + 1, 0.25, 0.18).rotateY(Math.atan2(-rz, rx)).translate(x, y + top - 0.4, z),
  );
  panels.forEach((panel, i) => {
    const along = (i - (panels.length - 1) / 2) * (PANEL.width + PANEL.gap);
    const face = (up: number, height: number, picture: Picture): Face => ({
      centre: [x + rx * along - hx * 0.12, y + up, z + rz * along - hz * 0.12],
      right: [rx, rz],
      size: [PANEL.width, height],
      picture,
    });
    parts.faces.push(face(PANEL.bottom + PANEL.height / 2, PANEL.height, lanePanel(panel)));
    parts.faces.push(face(PANEL.bottom - PANEL.signals / 2 - 0.05, PANEL.signals, dark));
  });
}

const NOTE_WIDTH = 0.8;
/** Names hang above the awnings of the shops; with an explanation below they hang lower, to be read */
const ABOVE_SHOPS_UP = 4.5;
const POST_PLATE_UP = 2.5;

/** Pixels of a name in the shared picture: enough to read it from a few steps */
const SHARPNESS = 0.6;

type Boards = Map<string, ReturnType<typeof nameBoard>>;

/** One picture for every name, however often it hangs */
function boardOf(boards: Boards, text: string): ReturnType<typeof nameBoard> {
  const board = boards.get(text) ?? nameBoard(text);
  boards.set(text, board);
  return board;
}

function nameBoard(text: string): { picture: Picture; width: number } {
  const full = namePlate(text);
  const picture: Picture = {
    width: Math.ceil(full.width * SHARPNESS),
    height: Math.ceil(full.height * SHARPNESS),
    paint: (context) => {
      context.scale(SHARPNESS, SHARPNESS);
      full.paint(context);
    },
  };
  return { picture, width: widthOfPlate(text) };
}

export const widthOfPlate = (text: string): number => namePlate(text).width * PLATE.perPixel;

/** Plates of the corners of a tile: one picture for every name */
function addStreetPlates(parts: Parts, plates: readonly Plate[], tools: SignTools): void {
  const boards: Boards = new Map();
  for (const { name, at, right, onPost } of plates) {
    const board = boardOf(boards, name);
    const [x, z] = at;
    const ground = tools.groundAt(x, z);
    const up = onPost ? POST_PLATE_UP : PLATE.up;
    const size: Face['size'] = [board.width, PLATE.height];
    if (!onPost) {
      parts.faces.push({ centre: [x, ground + up, z], right, size, picture: board.picture });
      continue;
    }
    const tall = up + PLATE.height / 2;
    parts.metal.push(new CylinderGeometry(0.035, 0.035, tall, 6).translate(x, ground + tall / 2, z));
    tools.addObstacle({ x, z }, 0.08);
    for (const side of [1, -1] as const) {
      const [rx, rz] = [right[0] * side, right[1] * side];
      // Just in front of the post, on the side from which it is read
      const centre: Face['centre'] = [x - rz * 0.045, ground + up, z + rx * 0.045];
      parts.faces.push({ centre, right: [rx, rz], size, picture: board.picture });
    }
  }
}

function addPlate(
  parts: Parts,
  { at, text, note, up }: SignsContent['plates'][number],
  tools: SignTools,
  boards: Boards,
): void {
  const { picture, width } = boardOf(boards, text);
  const wall = nearestWall(at, tools.isHouse, width);
  if (!wall) return;
  const {
    at: [x, z],
    facing: [nx, nz],
  } = wall;
  parts.faces.push({
    centre: [x, tools.groundAt(x, z) + (up ?? (note ? PLATE.up : ABOVE_SHOPS_UP)), z],
    right: [nz, -nx],
    size: [width, PLATE.height],
    picture,
  });
  if (!note) return;
  const small = notePlate(note);
  const tall = (NOTE_WIDTH * small.height) / small.width;
  parts.faces.push({
    centre: [x, tools.groundAt(x, z) + PLATE.up - PLATE.height / 2 - 0.08 - tall / 2, z],
    right: [nz, -nx],
    size: [NOTE_WIDTH, tall],
    picture: small,
  });
}

/** Group with the signs of the given entries, empty if there are none */
export function drawSigns(
  { posts, gantries, plates }: Pick<SignsContent, 'posts' | 'gantries' | 'plates'>,
  tools: SignTools,
  streetPlates: readonly Plate[] = [],
): Group {
  const parts: Parts = { metal: [], faces: [] };
  for (const post of posts) addPost(parts, post, tools);
  for (const gantry of gantries) addGantry(parts, gantry, tools);
  const boards: Boards = new Map();
  for (const plate of plates) addPlate(parts, plate, tools, boards);
  addStreetPlates(parts, streetPlates, tools);
  const group = new Group();
  if (parts.metal.length) {
    const material = new MeshStandardMaterial({ color: 0x70777a, roughness: 0.5, metalness: 0.4 });
    material.userData.placed = true;
    const metal = new Mesh(mergeGeometries(parts.metal), material);
    metal.castShadow = true;
    group.add(metal);
  }
  if (parts.faces.length) group.add(drawFaces(parts.faces));
  return group;
}
