// Reflection without drawing the picture twice: mirrored copies of shore, trees, houses and sky stand below the surface
import {
  Mesh,
  Plane,
  SphereGeometry,
  Vector3,
  type Camera,
  type Group,
  type Material,
  type MeshBasicMaterial,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import type { Bounds } from '../../../domain/city/ring';

export interface Mirror {
  group: Group;
  bounds: Bounds;
  level: number;
}

const REACH_M = 170;
const SKY_RADIUS_M = 870;

/** Shows only what would stand above the surface. */
export const clipBelow = (level: number): Plane => new Plane(new Vector3(0, -1, 0), level);

/** Upper half of a ball with the same places in the picture as the whole sky. */
function createHalfSky(): SphereGeometry {
  const geometry = new SphereGeometry(SKY_RADIUS_M, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2);
  const { uv } = geometry.attributes;
  if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + uv.getY(i) * 0.5);
  return geometry;
}

/** Only the nearest pond reflects, because all others would need their own sky. */
export class Reflection {
  readonly #mirrors: Mirror[] = [];
  readonly #materials = new Map<string, Material>();
  readonly #sky: Mesh;
  readonly #mirroredSky: Mesh;
  readonly #gate: MeshBasicMaterial;
  #lastFrame = -1;

  constructor(scene: Object3D, sky: Mesh, gate: MeshBasicMaterial) {
    this.#sky = sky;
    this.#gate = gate;
    this.#mirroredSky = new Mesh(createHalfSky(), sky.material);
    this.#mirroredSky.visible = false;
    this.#mirroredSky.frustumCulled = false;
    this.#mirroredSky.renderOrder = -4;
    scene.add(this.#mirroredSky);
  }

  add(mirror: Mirror): void {
    this.#mirrors.push(mirror);
  }

  remove(mirror: Mirror): void {
    this.#mirrors.splice(this.#mirrors.indexOf(mirror), 1);
  }

  /** The same material for the mirrored world of one level. */
  materialFor(material: Material, level: number): Material {
    const key = `${material.uuid}${level}`;
    let clipped = this.#materials.get(key);
    if (!clipped) {
      clipped = material.clone();
      // Three.js compares shaders by the text of these functions, a wrapper would mix them up
      /* eslint-disable @typescript-eslint/unbound-method */
      clipped.onBeforeCompile = material.onBeforeCompile;
      clipped.customProgramCacheKey = material.customProgramCacheKey;
      /* eslint-enable @typescript-eslint/unbound-method */
      clipped.clippingPlanes = [clipBelow(level)];
      this.#materials.set(key, clipped);
    }
    return clipped;
  }

  /** Runs once per picture, before the first water is drawn. Returns whether it did. */
  update(renderer: WebGLRenderer, { position }: Camera): boolean {
    const { frame } = renderer.info.render;
    if (frame === this.#lastFrame) return false;
    this.#lastFrame = frame;
    const level = this.#nearestLevel(position);
    for (const { group, level: own } of this.#mirrors) group.visible = own === level;
    this.#mirroredSky.visible = level !== null;
    this.#gate.colorWrite = level === null;
    if (level !== null) this.#placeSky(level);
    return true;
  }

  #nearestLevel({ x, y, z }: Vector3): number | null {
    let nearest: number | null = null;
    let shortest = REACH_M;
    for (const { bounds, level } of this.#mirrors) {
      const distance = Math.hypot(
        Math.max(bounds.minX - x, 0, x - bounds.maxX),
        Math.max(bounds.minZ - z, 0, z - bounds.maxZ),
      );
      if (distance < shortest && y > level) [shortest, nearest] = [distance, level];
    }
    return nearest;
  }

  #placeSky(level: number): void {
    const { position, rotation, scale } = this.#sky;
    this.#mirroredSky.position.set(position.x, 2 * level - position.y, position.z);
    this.#mirroredSky.rotation.y = rotation.y;
    this.#mirroredSky.scale.set(scale.x * 0.98, -scale.y * 0.98, scale.z * 0.98);
  }
}
