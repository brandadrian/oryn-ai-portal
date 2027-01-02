// Draws the small things of content/<year>/street-things.json. All things that look the same are one instanced
// mesh, so that a whole city of them costs only a few draw calls
import {
  BoxGeometry,
  BufferAttribute,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { StreetThing } from '../../../content/schemas/street-things';
import type { Point } from '../../../shared/geometry';
import { hideFarAway } from '../../building-kit/nearby-details';
import type { PlaceTools } from '../../building-kit/place-tools';
import { paintTexture } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';

export type StreetThingTools = Pick<PlaceTools, 'groundAt' | 'addObstacle'>;
type Bench = Extract<StreetThing, { kind: 'bench' }>;
type StopSign = Extract<StreetThing, { kind: 'stop-sign' }>;
type Triple = [number, number, number];

const SIDES = 12;
/** Things farther apart than this are separate meshes, so that only what is in the picture is drawn */
const CELL_M = 150;
/** From here to the middle of a square its things are only a few pixels high */
const VISIBLE_M = 240;
const STEEL = 0x8d9496;
const DARK = 0x33393c;
const STONE = 0xb3b0a6;
const BENCH_COLORS = { wood: 0x9a6b42, steel: 0xa5abae, black: 0x2c2f31 } as const;
const BOARD_WIDTH_M = 0.8;
const BOARD_HEIGHT_M = 0.6;
const BOARD_MIDDLE_M = 2.5;
/** Circles that keep the player out */
export const RADIUS = {
  'litter-bin': 0.26,
  bollard: 0.2,
  'post-box': 0.25,
  'stop-sign': 0.1,
  bench: 0.5,
} as const;

/** Gives every corner of a part the same colour, so that all parts of a thing fit into one mesh */
function paint(part: BufferGeometry, color: number, [x, y, z]: Triple): BufferGeometry {
  const flat = part.index ? part.toNonIndexed() : part;
  flat.translate(x, y, z);
  const linear = new MeshStandardMaterial({ color }).color;
  const count = (flat.getAttribute('position') as BufferAttribute).count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) linear.toArray(colors, i * 3);
  flat.setAttribute('color', new BufferAttribute(colors, 3));
  return flat;
}

/** Boards thinner than this get sharp edges: nobody sees the rounding, and it costs nine times the triangles */
const THIN_M = 0.07;

function slab([width, height, depth]: Triple, color: number, at: Triple, lean = 0): BufferGeometry {
  const thinnest = Math.min(width, height, depth);
  const body =
    thinnest < THIN_M
      ? new BoxGeometry(width, height, depth)
      : new RoundedBoxGeometry(width, height, depth, 1, thinnest * 0.4);
  return paint(body.rotateX(lean), color, at);
}
const post = ([top, foot, height]: Triple, color: number, at: Triple): BufferGeometry =>
  paint(new CylinderGeometry(top, foot, height, SIDES), color, at);
const dome = (radius: number, squash: number, color: number, at: Triple): BufferGeometry =>
  paint(new SphereGeometry(radius, SIDES, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, squash, 1), color, at);

/** Seat of four slats on two frames, facing +z */
function benchParts({ material, backrest }: Bench): BufferGeometry[] {
  const color = BENCH_COLORS[material];
  const parts = [-0.17, -0.055, 0.06, 0.175].map((z) => slab([1.9, 0.045, 0.095], color, [0, 0.46, z]));
  for (const x of [-0.75, 0.75]) {
    for (const z of [-0.17, 0.17]) parts.push(slab([0.06, 0.45, 0.06], DARK, [x, 0.22, z]));
    parts.push(slab([0.06, 0.05, 0.44], DARK, [x, 0.42, 0]));
    if (backrest) parts.push(slab([0.05, 0.5, 0.05], DARK, [x, 0.68, -0.22], -0.14));
  }
  if (backrest)
    for (const y of [0.66, 0.8, 0.93])
      parts.push(slab([1.9, 0.1, 0.035], color, [0, y, -0.19 - (y - 0.46) * 0.14], -0.14));
  return parts;
}

const PARTS = {
  'litter-bin': (): BufferGeometry[] => [
    post([0.17, 0.17, 0.08], DARK, [0, 0.04, 0]),
    post([0.23, 0.2, 0.82], STEEL, [0, 0.49, 0]),
    post([0.15, 0.15, 0.12], 0x14171a, [0, 0.96, 0]),
    post([0.25, 0.25, 0.04], STEEL, [0, 1.04, 0]),
    dome(0.25, 0.4, STEEL, [0, 1.06, 0]),
  ],
  bollard: (): BufferGeometry[] => [
    post([0.2, 0.21, 0.08], STONE, [0, 0.04, 0]),
    post([0.15, 0.18, 0.72], STONE, [0, 0.44, 0]),
    post([0.17, 0.17, 0.05], STONE, [0, 0.8, 0]),
    dome(0.17, 0.75, STONE, [0, 0.82, 0]),
  ],
  'post-box': (): BufferGeometry[] => [
    post([0.05, 0.05, 0.9], DARK, [0, 0.45, 0]),
    slab([0.46, 0.56, 0.3], 0xffcc00, [0, 1.16, 0]),
    slab([0.3, 0.035, 0.02], 0x1b1b1b, [0, 1.3, 0.15]),
    slab([0.3, 0.2, 0.012], 0xf2f2ee, [0, 1.07, 0.15]),
  ],
  'stop-sign': (): BufferGeometry[] => [
    post([0.045, 0.045, 2.85], STEEL, [0, 1.42, 0]),
    post([0.11, 0.13, 0.06], DARK, [0, 0.03, 0]),
    slab([BOARD_WIDTH_M + 0.04, BOARD_HEIGHT_M + 0.04, 0.05], 0x22314f, [0, BOARD_MIDDLE_M, 0]),
  ],
} as const;

const lookOf = (thing: StreetThing): string =>
  thing.kind === 'bench' ? `bench-${thing.material}-${String(thing.backrest)}` : thing.kind;
const partsOf = (thing: StreetThing): BufferGeometry[] =>
  thing.kind === 'bench' ? benchParts(thing) : PARTS[thing.kind]();

/** Things grouped by their look, in the order in which they first appear */
export function groupByLook<Thing>(things: Thing[], look: (thing: Thing) => string): Thing[][] {
  const groups = new Map<string, Thing[]>();
  for (const thing of things) {
    const key = look(thing);
    const group = groups.get(key);
    if (group) group.push(thing);
    else groups.set(key, [thing]);
  }
  return [...groups.values()];
}

const cellOf = ({ at: [x, z] }: StreetThing, cell: number): string =>
  `${Math.floor(x / cell)},${Math.floor(z / cell)}`;

/** Shapes, boards and the one material are built once and used in every tile */
const geometries = new Map<string, BufferGeometry>();
const boards = new Map<string, MeshStandardMaterial>();
let solid: MeshStandardMaterial | undefined;

function cached<Value>(store: Map<string, Value>, key: string, create: () => Value): Value {
  let value = store.get(key);
  if (!value) {
    value = create();
    store.set(key, value);
  }
  return value;
}

function instances(
  geometry: BufferGeometry,
  material: Material,
  things: StreetThing[],
  { groundAt }: StreetThingTools,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, things.length);
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const one = new Vector3(1, 1, 1);
  const place = new Matrix4();
  things.forEach(({ at: [x, z], turn: angle = 0 }, i) => {
    turn.setFromAxisAngle(up, angle);
    mesh.setMatrixAt(i, place.compose(new Vector3(x, groundAt(x, z), z), turn, one));
  });
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/** Name of the stop and the numbers of the lines in their colours */
function paintBoard({ stop, lines }: StopSign, colorOf: (line: string) => string): MeshStandardMaterial {
  return createPlacedSurface(
    paintTexture(256, 192, (context, fill) => {
      context.scale(0.5, 0.5);
      fill(0, 0, 512, 384, '#f4f4f0');
      fill(0, 0, 512, 104, '#22314f');
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = '#ffffff';
      context.font = 'bold 50px Arial';
      context.fillText(stop, 256, 54, 490);
      context.font = 'bold 50px Arial';
      lines.forEach((line, i) => {
        const x = 14 + (i % 4) * 122;
        const y = 122 + Math.floor(i / 4) * 86;
        fill(x, y, 112, 72, colorOf(line));
        context.fillStyle = '#111111';
        context.fillText(line, x + 56, y + 39, 104);
      });
    }),
  );
}

/** Both sides of the board, so that it can be read from both directions */
function boardGeometry(): BufferGeometry {
  const front = new PlaneGeometry(BOARD_WIDTH_M, BOARD_HEIGHT_M).translate(0, 0, 0.028);
  const back = front.clone().rotateY(Math.PI);
  return mergeGeometries([front, back]).translate(0, BOARD_MIDDLE_M, 0);
}

export function drawStreetThings(
  things: readonly StreetThing[],
  tools: StreetThingTools,
  colorOf: (line: string) => string,
  /** Size of the squares that are drawn on their own, Infinity if the things are few and close together anyway */
  cell = CELL_M,
): Group {
  const group = new Group();
  for (const near of groupByLook([...things], (thing) => cellOf(thing, cell))) {
    const square = drawSquare(near, tools, colorOf);
    const [first] = near;
    if (!first || cell === Infinity) group.add(square);
    else group.add(hideFarAway(square, middleOfCell(first, cell), VISIBLE_M));
  }
  for (const {
    kind,
    at: [x, z],
  } of things)
    tools.addObstacle({ x, z }, RADIUS[kind]);
  return group;
}

const middleOfCell = ({ at: [x, z] }: StreetThing, cell: number): Point => ({
  x: (Math.floor(x / cell) + 0.5) * cell,
  z: (Math.floor(z / cell) + 0.5) * cell,
});

function drawSquare(
  things: StreetThing[],
  tools: StreetThingTools,
  colorOf: (line: string) => string,
): Group {
  const group = new Group();
  if (!solid) {
    solid = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15 });
    solid.userData.placed = true;
  }
  for (const same of groupByLook(things, lookOf)) {
    const [first] = same;
    if (!first) continue;
    const geometry = cached(geometries, lookOf(first), () => mergeGeometries(partsOf(first)));
    const mesh = instances(geometry, solid, same, tools);
    mesh.castShadow = true;
    group.add(mesh);
  }
  const signs = things.filter((thing) => thing.kind === 'stop-sign');
  const boardOf = ({ stop, lines }: StopSign): string => `${stop}|${lines.join()}`;
  for (const same of groupByLook(signs, boardOf)) {
    const [first] = same;
    if (!first) continue;
    const geometry = cached(geometries, 'board', boardGeometry);
    const material = cached(boards, boardOf(first), () => paintBoard(first, colorOf));
    group.add(instances(geometry, material, same, tools));
  }
  return group;
}
