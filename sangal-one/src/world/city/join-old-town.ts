// The finished old town in a few bodies: walls with the same picture get their colour per corner, signs move to shared sheets
import {
  CanvasTexture,
  DoubleSide,
  InstancedMesh,
  Material,
  Matrix3,
  MeshStandardMaterial,
  Texture,
  Vector3,
  type BufferGeometry,
  type Mesh,
  type Object3D,
} from 'three';
import { isPlaster } from '../building-kit/facade-materials';
import type { SignMaterials } from '../building-kit/sign-materials';
import { addMesh, createGeometry, isMesh } from '../rendering/meshes';
import { PictureSheets, type SheetPlace } from '../rendering/picture-sheets';

/** Bodies are divided into cells of this size, so that only those in view are drawn. Walls have few triangles,
 * so large cells cost less than many draw calls */
const CELL_M = 220;
/** Larger pictures and bodies stay on their own */
const MOST_CORNERS = 30_000;
const SIGN_PX = { width: 512, height: 128 };

type PlainMesh = Mesh<BufferGeometry, MeshStandardMaterial>;

interface Part {
  material: Material;
  castsShadow: boolean;
  position: number[];
  normal: number[];
  uv: number[];
  color: number[];
}

/** The joined material has no effects, so only bodies without any can move to it. */
const hasEffects = (material: MeshStandardMaterial): boolean =>
  [
    material.transparent,
    material.alphaTest,
    material.vertexColors,
    material.emissiveMap,
    material.emissive.getHex(),
    material.normalMap,
    material.roughnessMap,
    material.bumpMap,
    material.metalness,
    material.roughness !== 1,
    material.onBeforeCompile !== Material.prototype.onBeforeCompile,
  ].some(Boolean);

function isJoinable(object: Object3D): object is PlainMesh {
  if (!isMesh(object) || object instanceof InstancedMesh) return false;
  const { material, geometry, visible, children } = object;
  if (!visible || children.length || !(material instanceof MeshStandardMaterial) || hasEffects(material))
    return false;
  const { position, normal, uv } = geometry.attributes;
  return Boolean(position && normal && uv) && (position?.count ?? 0) <= MOST_CORNERS;
}

/** A sign shows its picture once. Repeated pictures cannot be cut out of a sheet. */
const showsPictureOnce = ({ attributes }: BufferGeometry): boolean => {
  const values = attributes.uv?.array ?? [];
  for (const value of values) if (value < -0.001 || value > 1.001) return false;
  return true;
};

const isSmallCanvas = (texture: Texture): texture is CanvasTexture => {
  if (!(texture instanceof CanvasTexture)) return false;
  const { width, height } = texture.image as HTMLCanvasElement;
  return width <= SIGN_PX.width && height <= SIGN_PX.height;
};

class JoinedParts {
  readonly parts = new Map<string, Part>();
  readonly #sheets: PictureSheets;
  readonly #places = new Map<Texture, SheetPlace>();
  readonly #walls = new Map<Texture, Material>();

  constructor(sheets: PictureSheets) {
    this.#sheets = sheets;
  }

  /** Returns false if the body has to stay as it is. */
  add(mesh: PlainMesh): boolean {
    const { map } = mesh.material;
    if (!map) return false;
    if (isPlaster(map)) this.#addTriangles(mesh, this.#wallFor(map));
    else if (isSmallCanvas(map) && showsPictureOnce(mesh.geometry)) {
      const place = this.#placeOf(map);
      this.#addTriangles(mesh, place.material, place);
    } else return false;
    return true;
  }

  #wallFor(map: Texture): Material {
    let material = this.#walls.get(map);
    if (!material) {
      material = new MeshStandardMaterial({ map, vertexColors: true, side: DoubleSide });
      this.#walls.set(map, material);
    }
    return material;
  }

  #placeOf(map: CanvasTexture): SheetPlace {
    let place = this.#places.get(map);
    if (!place) {
      place = this.#sheets.add(map.image as HTMLCanvasElement);
      this.#places.set(map, place);
    }
    return place;
  }

  #addTriangles(mesh: PlainMesh, material: Material, place?: SheetPlace): void {
    const { geometry, castShadow } = mesh;
    const { position, normal, uv } = geometry.attributes;
    if (!position || !normal || !uv) return;
    mesh.updateMatrix();
    const turn = new Matrix3().getNormalMatrix(mesh.matrix);
    const { r, g, b } = mesh.material.color;
    const [corner, direction] = [new Vector3(), new Vector3()];
    const count = geometry.index?.count ?? position.count;
    let part: Part | undefined;
    for (let i = 0; i < count; i++) {
      const index = geometry.index?.getX(i) ?? i;
      corner.fromBufferAttribute(position, index).applyMatrix4(mesh.matrix);
      direction.fromBufferAttribute(normal, index).applyMatrix3(turn).normalize();
      // The first corner decides to which cell a triangle belongs
      if (i % 3 === 0 || !part) part = this.#partAt(corner, material, castShadow);
      part.position.push(corner.x, corner.y, corner.z);
      part.normal.push(direction.x, direction.y, direction.z);
      part.color.push(r, g, b);
      const [across, up] = [uv.getX(index), uv.getY(index)];
      if (place) part.uv.push(place.x + across * place.width, place.y + up * place.height);
      else part.uv.push(across, up);
    }
  }

  #partAt({ x, z }: Vector3, material: Material, castsShadow: boolean): Part {
    const key = `${material.uuid}${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}${castsShadow}`;
    let part = this.parts.get(key);
    if (!part) {
      part = { material, castsShadow, position: [], normal: [], uv: [], color: [] };
      this.parts.set(key, part);
    }
    return part;
  }
}

function findPictures(scene: Object3D): Set<Texture> {
  const found = new Set<Texture>();
  scene.traverse((object) => {
    if (!isMesh(object)) return;
    for (const material of [object.material].flat())
      if ('map' in material && material.map instanceof Texture) found.add(material.map);
  });
  return found;
}

export function joinOldTown(
  scene: Object3D,
  signs: SignMaterials,
  { sheetPx, signScale }: { sheetPx: number; signScale: number },
): void {
  const joined = new JoinedParts(new PictureSheets(sheetPx, signScale));
  const gone: Mesh[] = [];
  for (const object of scene.children) if (isJoinable(object) && joined.add(object)) gone.push(object);
  for (const mesh of gone) {
    scene.remove(mesh);
    mesh.geometry.dispose();
  }
  const inUse = findPictures(scene);
  signs.release((texture) => inUse.has(texture));
  for (const { material, castsShadow, position, normal, uv, color } of joined.parts.values())
    addMesh(scene, createGeometry({ position, normal, uv, color }), material).castShadow = castsShadow;
}
