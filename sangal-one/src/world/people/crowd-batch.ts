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

/** Room for people who come later, so that the batches are not made anew every time */
const SPARE_PEOPLE = 100;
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
 * Pieces with `userData.own` and those with the listed materials stay single meshes. The soft shadows are
 * drawn in one go too, with their own material.
 */
export class CrowdBatch {
  readonly #meshes = new Map<BufferGeometry, InstancedMesh>();
  #capacity = 0;
  #scene: Scene;
  #own: readonly Material[];
  #shadow: Material | null;

  constructor(scene: Scene, ownMaterials: readonly Material[], shadow: Material | null = null) {
    this.#scene = scene;
    this.#own = ownMaterials;
    this.#shadow = shadow;
  }

  /** The hero is batched like the others, so the list ends with them. */
  batch(people: readonly Member[], hero: Member): void {
    if (people.length >= this.#capacity) this.#grow(people.length + SPARE_PEOPLE);
    for (const instanced of this.#meshes.values()) instanced.count = 0;
    for (const person of [...people, hero]) {
      const group = person.group;
      if (!group.visible) continue;
      group.updateMatrixWorld(true);
      // A figure with a skeleton stands here instead
      if (group.userData.isModelled) continue;
      group.traverse((object) => {
        if (!isBatchable(object, this.#own)) return;
        const instanced = this.#instancedFor(object.geometry, object.material as Material);
        object.visible = false;
        instanced.setMatrixAt(instanced.count, object.matrixWorld);
        if (object.material !== this.#shadow)
          instanced.setColorAt(instanced.count, (object.material as MeshStandardMaterial).color);
        instanced.count++;
      });
    }
    for (const instanced of this.#meshes.values()) {
      if (!instanced.count) continue;
      if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
      instanced.instanceMatrix.needsUpdate = true;
    }
  }

  /** An instanced mesh cannot grow, so all are made again with more room */
  #grow(capacity: number): void {
    this.#capacity = capacity;
    for (const instanced of this.#meshes.values()) {
      this.#scene.remove(instanced);
      instanced.dispose();
    }
    this.#meshes.clear();
  }

  #instancedFor(geometry: BufferGeometry, material: Material): InstancedMesh {
    const known = this.#meshes.get(geometry);
    if (known) return known;
    // Shadows and clear things such as a glass need their own material, the rest shares a plain one
    const paint =
      material === this.#shadow || material.transparent
        ? material
        : new MeshStandardMaterial({ map: null, color: 0xffffff, side: DoubleSide });
    const instanced = new InstancedMesh(geometry, paint, (this.#capacity + 1) * PIECES_PER_PERSON);
    instanced.count = 0;
    instanced.frustumCulled = false;
    instanced.castShadow = false;
    instanced.receiveShadow = true;
    this.#scene.add(instanced);
    this.#meshes.set(geometry, instanced);
    return instanced;
  }
}
