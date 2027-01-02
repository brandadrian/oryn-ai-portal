// Loads shapes (.glb) with their pictures when they are first needed. Rules for the shapes: tools/models/README.md
import {
  DoubleSide,
  ImageLoader,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  SRGBColorSpace,
  Texture,
  type ColorSpace,
  type Material,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { ModelsContent } from '../../content/schemas/models';
import { releaseCanvasAfterUpload } from '../rendering/canvas-memory';
import { fitWidth } from '../rendering/picture-loader';

/** Meshes whose name starts like this are see-through and do not get the picture. */
const GLASS_PREFIX = 'glass';
const GLASS = { color: 0x1c2a33, opacity: 0.35, roughness: 0.05, metalness: 0.4 };
const ROUGHNESS = 0.82;
/** The picture that only says which part a place belongs to needs less detail */
const PARTS_SMALLER = 2;

export interface PictureSettings {
  /** Wider pictures of a look are scaled down before they go to the graphics card */
  maxWidthOf: (lookId: string) => number;
  sharp: number;
}

export interface ModelFiles {
  shape: (url: string) => Promise<Object3D>;
  picture: (url: string) => Promise<HTMLImageElement>;
}

/** Files of vehicles are packed by tools/models/pack.py and unpacked here */
export const createLoader = (): GLTFLoader => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

const browserFiles: ModelFiles = {
  shape: async (url) => (await createLoader().loadAsync(url)).scene,
  picture: (url) => new ImageLoader().loadAsync(url),
};

export class ModelLibrary {
  #content: ModelsContent;
  #settings: PictureSettings;
  #files: ModelFiles;
  #shapes = new Map<string, Promise<Object3D>>();
  #looks = new Map<string, Promise<Object3D | null>>();
  /** One texture for each picture, also if several looks use it */
  #textures = new Map<string, Promise<Texture>>();
  #glass: Material | null = null;

  constructor(content: ModelsContent, settings: PictureSettings, files: ModelFiles = browserFiles) {
    this.#content = content;
    this.#settings = settings;
    this.#files = files;
  }

  /**
   * A new copy of a look, standing at the origin. Shapes, pictures and materials are shared between copies.
   * Null if the look is unknown or a file is missing: the caller then keeps its own shape.
   */
  async create(lookId: string): Promise<Object3D | null> {
    let look = this.#looks.get(lookId);
    if (!look) {
      look = this.#load(lookId).catch((error: unknown) => {
        console.warn(`Model ${lookId} is not available`, error);
        return null;
      });
      this.#looks.set(lookId, look);
    }
    const original = await look;
    return original && clone(original);
  }

  async #load(lookId: string): Promise<Object3D> {
    const look = this.#content.looks.find(({ id }) => id === lookId);
    const model = this.#content.models.find(({ id }) => id === look?.model);
    if (!look || !model) throw new Error(`There is no entry for ${lookId}`);
    const maxWidth = this.#settings.maxWidthOf(lookId);
    const [shape, map, parts] = await Promise.all([
      this.#shape(model.file),
      this.#picture(look.picture, maxWidth),
      look.parts ? this.#files.picture(look.parts) : null,
    ]);
    const painted = new MeshStandardMaterial({ map, roughness: ROUGHNESS });
    if (parts) painted.userData.parts = this.#texture(parts, maxWidth / PARTS_SMALLER, NoColorSpace);
    const original = clone(shape);
    original.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.material = object.name.startsWith(GLASS_PREFIX) ? this.#glassMaterial() : painted;
    });
    return original;
  }

  #shape(url: string): Promise<Object3D> {
    let shape = this.#shapes.get(url);
    if (!shape) {
      shape = this.#files.shape(url);
      this.#shapes.set(url, shape);
    }
    return shape;
  }

  #picture(url: string, maxWidth: number): Promise<Texture> {
    let texture = this.#textures.get(url);
    if (!texture) {
      texture = this.#files.picture(url).then((image) => this.#texture(image, maxWidth));
      this.#textures.set(url, texture);
    }
    return texture;
  }

  #texture(image: HTMLImageElement, maxWidth: number, colorSpace: ColorSpace = SRGBColorSpace): Texture {
    const { sharp } = this.#settings;
    const texture = new Texture(image);
    if (image.width > maxWidth) {
      const canvas = document.createElement('canvas');
      Object.assign(canvas, fitWidth(image.width, image.height, maxWidth));
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      texture.image = canvas;
      releaseCanvasAfterUpload(texture);
    }
    // glTF counts the rows of a picture from the top
    texture.flipY = false;
    texture.colorSpace = colorSpace;
    texture.anisotropy = sharp;
    texture.needsUpdate = true;
    return texture;
  }

  #glassMaterial(): Material {
    this.#glass ??= new MeshStandardMaterial({
      ...GLASS,
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    });
    return this.#glass;
  }
}
