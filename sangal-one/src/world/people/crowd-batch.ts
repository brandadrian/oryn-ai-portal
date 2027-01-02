import {
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  type Group,
  type Material,
  type Object3D,
} from 'three';
import type { BufferGeometry, Scene } from 'three';

/** Pieces of a person that most people have, used to size the batches. */
const PIECES_PER_PERSON = 27;

interface Member {
  group: Group;
}

function isBatchable(object: Object3D, own: readonly Material[]): object is Mesh {
  return object instanceof Mesh && !object.userData.own && !own.includes(object.material as Material);
}

/**
 * Draws all passers-by with one instanced mesh for each shape, so that a crowd costs few draw calls.
 * Pieces with `userData.own` and those with the listed materials stay single meshes.
 */
export class CrowdBatch {
  #meshes: Map<BufferGeometry, InstancedMesh>;
  #scene: Scene;
  #own: readonly Material[];

  /** `meshes` may be handed in so that other scripts can look at the batches. */
  constructor(
    scene: Scene,
    ownMaterials: readonly Material[],
    meshes = new Map<BufferGeometry, InstancedMesh>(),
  ) {
    this.#meshes = meshes;
    this.#scene = scene;
    this.#own = ownMaterials;
  }

  /** The hero is batched like the others, so the list ends with them. */
  batch(people: readonly Member[], hero: Member): void {
    for (const instanced of this.#meshes.values()) instanced.count = 0;
    for (const person of [...people, hero]) {
      const group = person.group;
      if (!group.visible) continue;
      group.updateMatrixWorld(true);
      group.traverse((object) => {
        if (!isBatchable(object, this.#own)) return;
        const instanced = this.#instancedFor(object.geometry, people.length);
        object.visible = false;
        instanced.setMatrixAt(instanced.count, object.matrixWorld);
        instanced.setColorAt(instanced.count++, (object.material as MeshStandardMaterial).color);
      });
    }
    for (const instanced of this.#meshes.values()) {
      if (!instanced.count || !instanced.instanceColor) continue;
      instanced.instanceColor.needsUpdate = true;
      instanced.instanceMatrix.needsUpdate = true;
    }
  }

  #instancedFor(geometry: BufferGeometry, crowd: number): InstancedMesh {
    const known = this.#meshes.get(geometry);
    if (known) return known;
    const material = new MeshStandardMaterial({ map: null, color: 0xffffff, side: DoubleSide });
    const instanced = new InstancedMesh(geometry, material, (crowd + 1) * PIECES_PER_PERSON);
    instanced.count = 0;
    instanced.frustumCulled = false;
    instanced.castShadow = false;
    instanced.receiveShadow = true;
    this.#scene.add(instanced);
    this.#meshes.set(geometry, instanced);
    return instanced;
  }
}
