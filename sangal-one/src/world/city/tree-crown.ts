import { DoubleSide, MeshLambertMaterial, Vector3, type BufferGeometry, type IUniform } from 'three';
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

const LEAVES_PX = 256;

function paintLeaves(context: CanvasRenderingContext2D, random: Random): void {
  context.clearRect(0, 0, LEAVES_PX, LEAVES_PX);
  for (let i = 0; i < 210; i++) {
    const angle = random() * 7;
    const distance = Math.sqrt(random()) * 104;
    const tone = 120 + random() * 110;
    context.save();
    context.translate(128 + distance * Math.cos(angle), 128 + distance * Math.sin(angle));
    context.rotate(random() * 7);
    context.fillStyle = `rgb(${Math.trunc(tone * 0.86)},${Math.trunc(tone)},${Math.trunc(tone * 0.6)})`;
    context.beginPath();
    context.ellipse(0, 0, 15 + random() * 7, 7 + random() * 3, 0, 0, 7);
    context.fill();
    context.fillStyle = '#00000022';
    context.fillRect(-15, -0.7, 30, 1.4);
    context.restore();
  }
}

/** Leaves closer to the camera than `clearance` are left out, with a soft edge, so that they do not hide the player. */
export function createLeafMaterial(random: Random, clearance: IUniform<number>): MeshLambertMaterial {
  const material = new MeshLambertMaterial({
    alphaTest: 0.45,
    side: DoubleSide,
    map: paintTexture(LEAVES_PX, LEAVES_PX, (context) => {
      paintLeaves(context, random);
    }),
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.leafClear = clearance;
    shader.fragmentShader =
      'uniform float leafClear;\n' +
      shader.fragmentShader
        .replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\nif(smoothstep(leafClear,leafClear+2.5,vFogDepth)<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;',
        )
        // Both sides are lit in the same way: all normals point away from the middle of the crown
        .replace(
          '#include <normal_fragment_begin>',
          'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
        );
  };
  return material;
}
