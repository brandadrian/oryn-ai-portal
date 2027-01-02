import {
  DoubleSide,
  MeshLambertMaterial,
  Vector3,
  type BufferGeometry,
  type IUniform,
  type Texture,
} from 'three';
import type { Random } from '../../shared/random';
import { paintTexture } from '../rendering/canvas-texture';
import { createGeometry } from '../rendering/meshes';

/** Turn between two leaves that spreads them evenly */
const GOLDEN_ANGLE = 2.39996;
/** Corners of a leaf: two triangles */
const LEAF_CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, -1],
  [1, 1],
  [-1, 1],
] as const;
interface Lobe {
  middle: Vector3;
  radius: number;
}

function createLobes(random: Random): Lobe[] {
  const lobes: Lobe[] = [{ middle: new Vector3(0, 0.08, 0), radius: 0.72 }];
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4 + random();
    const up = -0.4 + i * 0.17 + random() * 0.1;
    const out = 0.62 - Math.max(0, up) * 0.45;
    const radius = 0.36 + random() * 0.14;
    lobes.push({ middle: new Vector3(Math.cos(angle) * out, up, Math.sin(angle) * out), radius });
  }
  return lobes;
}

/** Crown of a tree made of leaves as large as a hand, one metre in radius. */
export function createCrown(random: Random): BufferGeometry {
  const lists = { position: [] as number[], normal: [] as number[], uv: [] as number[] };
  for (const { middle, radius } of createLobes(random)) {
    const leaves = radius > 0.6 ? 26 : 11;
    for (let leaf = 0; leaf < leaves; leaf++) {
      const up = 1 - (2 * (leaf + 0.5)) / leaves;
      const angle = leaf * GOLDEN_ANGLE + random();
      const around = Math.sqrt(1 - up * up);
      const distance = radius * (0.75 + random() * 0.35);
      const [x, z] = [Math.cos(angle) * around, Math.sin(angle) * around];
      const at = new Vector3(middle.x + x * distance, middle.y + up * distance, middle.z + z * distance);
      const normal = new Vector3(x, up, z).multiplyScalar(0.6).add(at).normalize();
      addLeaf(lists, at, normal, random);
    }
  }
  return createGeometry(lists);
}

const CORNERS_OF_LEAF = 6;
/** One leaf of so many is left for far away */
const FAR_LEAVES = 3;

/** The same crown with fewer but larger leaves, for trees that are far away. */
export function thinCrown(crown: BufferGeometry): BufferGeometry {
  const { position, normal, uv } = crown.attributes;
  const lists = { position: [] as number[], normal: [] as number[], uv: [] as number[] };
  if (!position || !normal || !uv) return crown;
  const [corner, middle] = [new Vector3(), new Vector3()];
  for (let first = 0; first < position.count; first += CORNERS_OF_LEAF * FAR_LEAVES) {
    middle.set(0, 0, 0);
    for (let i = first; i < first + CORNERS_OF_LEAF; i++)
      middle.addScaledVector(corner.fromBufferAttribute(position, i), 1 / CORNERS_OF_LEAF);
    for (let i = first; i < first + CORNERS_OF_LEAF; i++) {
      corner.fromBufferAttribute(position, i).sub(middle).multiplyScalar(Math.sqrt(FAR_LEAVES)).add(middle);
      lists.position.push(corner.x, corner.y, corner.z);
      lists.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      lists.uv.push(uv.getX(i), uv.getY(i));
    }
  }
  return createGeometry(lists);
}

function addLeaf(
  lists: { position: number[]; normal: number[]; uv: number[] },
  at: Vector3,
  normal: Vector3,
  random: Random,
): void {
  const size = 0.2 + random() * 0.13;
  const right = new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).cross(normal).normalize();
  const top = new Vector3().crossVectors(normal, right);
  // Lit a little more from above than it really lies
  normal.y += 0.35;
  normal.normalize();
  top.addScaledVector(normal, random() * 0.9 - 0.45).normalize();
  for (const [across, up] of LEAF_CORNERS) {
    const corner = at
      .clone()
      .addScaledVector(right, across * size)
      .addScaledVector(top, up * size);
    lists.position.push(corner.x, corner.y, corner.z);
    lists.normal.push(normal.x, normal.y, normal.z);
    lists.uv.push((across + 1) / 2, (up + 1) / 2);
  }
}

const LEAVES_PX = 512;
const LEAVES_PER_CARD = 85;

type Outline = (context: CanvasRenderingContext2D) => void;

/** One closed line through points given around the leaf, the stalk is at the left */
function tracePoints(
  context: CanvasRenderingContext2D,
  points: readonly (readonly [number, number])[],
): void {
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.closePath();
  context.fill();
}

/** A star with `tips` points, `depth` says how deep it is cut between them */
const lobed =
  (tips: number, depth: number, size: number): Outline =>
  (context) => {
    const points = Array.from({ length: tips * 2 }, (_, i): [number, number] => {
      const angle = (i / (tips * 2)) * Math.PI * 2;
      const radius = size * (i % 2 ? 1 - depth : 1);
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    });
    tracePoints(context, points);
  };

/** Lime: a heart with a tip */
const heart: Outline = (context) => {
  context.beginPath();
  context.moveTo(-9, 0);
  context.bezierCurveTo(-18, -18, 8, -15, 19, 0);
  context.bezierCurveTo(8, 15, -18, 18, -9, 0);
  context.fill();
};

/** Beech: oval with a tip at both ends */
const oval: Outline = (context) => {
  context.beginPath();
  context.moveTo(-18, 0);
  context.quadraticCurveTo(0, -17, 18, 0);
  context.quadraticCurveTo(0, 17, -18, 0);
  context.fill();
};

/** Chestnut: long leaflets from one point */
const hand: Outline = (context) => {
  for (let finger = -2; finger <= 2; finger++) {
    context.save();
    context.rotate(finger * 0.62);
    context.beginPath();
    context.ellipse(15, 0, 15 - Math.abs(finger) * 2.5, 4.6, 0, 0, 7);
    context.fill();
    context.restore();
  }
};

/** Lime, maple, beech and chestnut, and how much of each green they have */
const KINDS: readonly { draw: Outline; tint: readonly [red: number, blue: number] }[] = [
  { draw: heart, tint: [0.9, 0.58] },
  { draw: lobed(5, 0.48, 17), tint: [0.84, 0.55] },
  { draw: oval, tint: [0.76, 0.6] },
  { draw: hand, tint: [0.8, 0.52] },
];

function paintLeaves(context: CanvasRenderingContext2D, random: Random, fineness: number): void {
  const width = LEAVES_PX * fineness;
  /** Width of the part of the picture with one kind of leaf */
  const kindWidth = width / 2;
  const count = LEAVES_PER_CARD * fineness ** 2;
  context.clearRect(0, 0, width, width);
  KINDS.forEach(({ draw, tint: [red, blue] }, kind) => {
    const [middleX, middleY] = [((kind % 2) + 0.5) * kindWidth, (Math.floor(kind / 2) + 0.5) * kindWidth];
    for (let i = 0; i < count; i++) {
      const angle = random() * 7;
      const distance = Math.sqrt(random()) * 100 * fineness;
      const tone = 120 + random() * 110;
      context.save();
      context.translate(middleX + distance * Math.cos(angle), middleY + distance * Math.sin(angle));
      context.rotate(random() * 7);
      context.fillStyle = `rgb(${Math.trunc(tone * red)},${Math.trunc(tone)},${Math.trunc(tone * blue)})`;
      draw(context);
      context.fillStyle = '#00000026';
      context.fillRect(-13, -0.7, 28, 1.4);
      context.restore();
    }
  });
}

/** `fineness` 2 paints leaves of half the size, on a picture twice as wide. */
export const createLeafPicture = (random: Random, fineness = 1): Texture =>
  paintTexture(LEAVES_PX * fineness, LEAVES_PX * fineness, (context) => {
    paintLeaves(context, random, fineness);
  });

/** Which tree this is, from its place: the same for all its leaves */
const TREE_KIND = `
#ifdef USE_INSTANCING
float treeHash=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
#else
float treeHash=0.;
#endif
vMapUv=vMapUv*.5+.5*vec2(mod(floor(treeHash*4.),2.),floor(treeHash*2.));
// Six corners make one leaf
vLeaf=fract(float(gl_VertexID/6)*.61803);`;

/** Taller or broader crowns */
const TREE_SHAPE = `
#ifdef USE_INSTANCING
float shapeHash=fract(sin(dot(instanceMatrix[3].xz,vec2(39.346,11.135)))*24634.6345);
transformed.xz*=.88+.24*shapeHash;
transformed.y*=1.1-.18*shapeHash;
#endif`;

/**
 * Leaves closer to the camera than `clearance` are left out, one whole leaf after the other, so that they do not
 * hide the player and no pattern of dots shows.
 */
export function createLeafMaterial(
  random: Random,
  clearance: IUniform<number>,
  picture: Texture | null = null,
): MeshLambertMaterial {
  const material = new MeshLambertMaterial({
    alphaTest: 0.45,
    // Soft edges of the leaves where the picture is smoothed
    alphaToCoverage: true,
    side: DoubleSide,
    map: picture ?? createLeafPicture(random),
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.leafClear = clearance;
    shader.vertexShader =
      'varying float vLeaf;\n' +
      shader.vertexShader
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n${TREE_KIND}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${TREE_SHAPE}`);
    shader.fragmentShader =
      'uniform float leafClear;varying float vLeaf;\n' +
      shader.fragmentShader
        .replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\nif(smoothstep(leafClear,leafClear+2.5,vFogDepth)<=vLeaf*.98+.01)discard;',
        )
        // Both sides are lit in the same way: all normals point away from the middle of the crown
        .replace(
          '#include <normal_fragment_begin>',
          'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
        );
  };
  return material;
}
