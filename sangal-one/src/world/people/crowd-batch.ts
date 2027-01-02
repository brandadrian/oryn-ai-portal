import { DoubleSide, InstancedMesh, Mesh, MeshStandardMaterial, type Group, type Material } from 'three';
import type { BufferGeometry, Scene, Vector3 } from 'three';

/** Room for people who come later, so that the batches are not made anew every time */
const SPARE_PEOPLE = 100;
/** Pieces of a person that most people have, used to size the batches. */
const PIECES_PER_PERSON = 27;

interface Member {
  group: Group;
}

/** With a skeleton the body is drawn by NearBatch, the shadow and the glass still here */
function piecesOf(group: Group, shadow: Material | null): Mesh[] {
  const pieces: Mesh[] = [];
  const isModelled = group.userData.isModelled === true;
  const isKept = (object: Mesh) =>
    isModelled ? object.material === shadow || object.userData.isHeld === true : !object.userData.own;
  group.traverse((object) => {
    if (object instanceof Mesh && isKept(object as Mesh)) pieces.push(object as Mesh);
  });
  return pieces;
}

/**
 * Draws all passers-by with one instanced mesh for each shape, so that a crowd costs few draw calls.
 * Pieces with `userData.own` stay single meshes. Pieces with one of the shared materials keep it, all
 * others only keep its colour.
 */
export class CrowdBatch {
  readonly #meshes = new Map<BufferGeometry, InstancedMesh>();
  #capacity = 0;
  #scene: Scene;
  #shared: readonly Material[];
  #shadow: Material | null;

  constructor(scene: Scene, shared: readonly Material[], shadow: Material | null = null) {
    this.#scene = scene;
    this.#shared = shared;
    this.#shadow = shadow;
  }

  /** Who is not in the picture is left out. The hero is batched like the others, so the list ends with them. */
  batch(people: readonly Member[], hero: Member, isSeen: (place: Vector3) => boolean = () => true): void {
    if (people.length >= this.#capacity) this.#grow(people.length + SPARE_PEOPLE);
    for (const instanced of this.#meshes.values()) instanced.count = 0;
    for (const person of [...people, hero]) {
      const group = person.group;
      if (!group.visible) continue;
      const isDrawn = person === hero || isSeen(group.position);
      if (isDrawn) group.updateMatrixWorld(true);
      for (const piece of piecesOf(group, this.#shadow)) this.#draw(piece, isDrawn);
    }
    for (const instanced of this.#meshes.values()) {
      if (!instanced.count) continue;
      if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
      instanced.instanceMatrix.needsUpdate = true;
    }
  }

  /** Takes the single piece out of the picture and puts it into the one of all, if the person is in view. */
  #draw(piece: Mesh, isDrawn: boolean): void {
    const material = piece.material as MeshStandardMaterial;
    // Details are switched on and off by distance, so their own switch stays and another one hides the piece
    if (piece.userData.detail) {
      piece.layers.disableAll();
      if (!piece.visible) return;
    } else piece.visible = false;
    if (!isDrawn) return;
    const instanced = this.#instancedFor(piece.geometry, material);
    instanced.setMatrixAt(instanced.count, piece.matrixWorld);
    if (!this.#keepsMaterial(material)) instanced.setColorAt(instanced.count, material.color);
    instanced.count++;
  }

  /** Shadows, faces and clear things such as a glass need their own material, the rest shares a plain one */
  #keepsMaterial(material: Material): boolean {
    return material === this.#shadow || material.transparent || this.#shared.includes(material);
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
    const paint = this.#keepsMaterial(material)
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
