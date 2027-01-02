import { Color, Object3D, Vector3, type BufferGeometry, type Material } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { Size } from '../../../building-kit/shape-builder';
import { joinCopies } from '../../../rendering/merge-meshes';
import { addMesh, createCopies, type Copy } from '../../../rendering/meshes';

/** Up to this number of copies, a body is joined with the others of its place */
const FEW_COPIES = 12;
/** Turn around the height, tilt to the side and nod forwards */
export type LumpTurn = readonly [turn: number, tilt?: number, nod?: number];

/** Small parts in their true height, joined per place and body into copies of one mesh */
export class Lumps {
  readonly #places = new Map<string, Map<BufferGeometry, Copy[]>>();
  readonly #pose = new Object3D();
  readonly #thin: BufferGeometry;

  /** `thin` is the body of rods when no other is given */
  constructor(thin: BufferGeometry) {
    this.#thin = thin;
  }

  add(
    place: string,
    body: BufferGeometry,
    [at, size]: readonly [Position, Size],
    color: number | string,
    turn?: LumpTurn,
  ): void {
    const [direction = 0, tilt = 0, nod = 0] = turn ?? [];
    this.#pose.position.set(...at);
    this.#pose.rotation.set(nod, direction, tilt, 'YXZ');
    this.#pose.scale.set(...size);
    this.#keep(place, body, color);
  }

  /** Round bar from one point to another */
  rod(
    place: string,
    [from, to]: readonly [Position, Position],
    radius: number,
    color: number | string,
    body = this.#thin,
  ): void {
    const start = new Vector3(...from);
    const end = new Vector3(...to);
    const direction = end.clone().sub(start);
    const length = direction.length();
    this.#pose.position.copy(start.add(end).multiplyScalar(0.5));
    this.#pose.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize());
    this.#pose.scale.set(radius * 2, length, radius * 2);
    this.#keep(place, body, color);
  }

  addTo(scene: Object3D, material: Material): void {
    const colored = material.clone();
    colored.vertexColors = true;
    for (const bodies of this.#places.values()) {
      const rare = [...bodies].filter(([, copies]) => copies.length <= FEW_COPIES);
      if (rare.length) addMesh(scene, joinCopies(rare), colored);
      for (const [body, copies] of bodies) {
        if (copies.length <= FEW_COPIES) continue;
        const mesh = createCopies(body, material, copies);
        mesh.computeBoundingSphere();
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
      }
    }
  }

  #keep(place: string, body: BufferGeometry, color: number | string): void {
    this.#pose.updateMatrix();
    let bodies = this.#places.get(place);
    if (!bodies) {
      bodies = new Map();
      this.#places.set(place, bodies);
    }
    let copies = bodies.get(body);
    if (!copies) {
      copies = [];
      bodies.set(body, copies);
    }
    copies.push([this.#pose.matrix.clone(), new Color(color).getHex()]);
  }
}
