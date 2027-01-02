// Draws the people with a skeleton: everybody with the same body and clothes in one draw call, each with an
// own pose and own colours. three.js cannot do this by itself, so the shader reads both from a small table
import {
  BufferGeometry,
  Color,
  DataTexture,
  FloatType,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  RGBAFormat,
  type Scene,
  type Texture,
} from 'three';
import { COLOURED_PARTS, type PersonColours } from '../../domain/people/near-colours';
import type { ModelPerson } from './model-person';

/** Colours in which tools/models/build_people.py paints the parts, in the order of COLOURED_PARTS */
const PAINTED = [0xc99478, 0x7a5a42, 0xb4b4b4, 0xb4b4b4, 0xb4b4b4, 0x6b6b6b].map((hex) => new Color(hex));
const MOST_BONES = 24;
const TEXELS_PER_BONE = 4;
const COLOURS_AT = MOST_BONES * TEXELS_PER_BONE;
const TABLE_WIDTH = COLOURS_AT + COLOURED_PARTS.length;

const VERTEX_TOP = /* glsl */ `
attribute float person;
attribute vec4 skinIndex;
attribute vec4 skinWeight;
uniform highp sampler2D personTable;
flat varying int vPerson;
mat4 boneOf(float index) {
  int x = int(index) * ${TEXELS_PER_BONE};
  int y = int(person);
  return mat4(
    texelFetch(personTable, ivec2(x, y), 0), texelFetch(personTable, ivec2(x + 1, y), 0),
    texelFetch(personTable, ivec2(x + 2, y), 0), texelFetch(personTable, ivec2(x + 3, y), 0));
}`;
const VERTEX_NORMAL = /* glsl */ `
vPerson = int(person);
mat4 posed = boneOf(skinIndex.x) * skinWeight.x + boneOf(skinIndex.y) * skinWeight.y
  + boneOf(skinIndex.z) * skinWeight.z + boneOf(skinIndex.w) * skinWeight.w;
objectNormal = mat3(posed) * objectNormal;`;
const VERTEX_PLACE = /* glsl */ `transformed = (posed * vec4(transformed, 1.0)).xyz;`;

const FRAGMENT_TOP = /* glsl */ `
uniform highp sampler2D personTable;
uniform sampler2D partsMap;
flat varying int vPerson;
vec3 tintOf(int part) { return texelFetch(personTable, ivec2(${COLOURS_AT} + part, vPerson), 0).rgb; }`;
// The corners of the colour cube stand for the parts, see MAP_COLOURS in build_people.py. Magenta keeps its colour
const FRAGMENT_COLOUR = /* glsl */ `
vec3 is = texture2D(partsMap, vMapUv).rgb;
vec3 no = 1.0 - is;
float skinPart = no.r * no.g * no.b, hairPart = no.r * no.g * is.b, topPart = is.r * no.g * no.b;
float secondPart = is.r * is.g * no.b, bottomPart = no.r * is.g * no.b, shoesPart = no.r * is.g * is.b;
float coloured = skinPart + hairPart + topPart + secondPart + bottomPart + shoesPart;
diffuseColor.rgb *= tintOf(0) * skinPart + tintOf(1) * hairPart + tintOf(2) * topPart
  + tintOf(3) * secondPart + tintOf(4) * bottomPart + tintOf(5) * shoesPart + (1.0 - coloured);`;

/** A copy of the material of a look that takes pose and colours from the table. */
function personMaterial(look: MeshStandardMaterial, table: DataTexture): MeshStandardMaterial {
  const material = look.clone();
  const parts = look.userData.parts as Texture;
  // A copy of the data of a picture would load it twice
  material.userData = {};
  material.onBeforeCompile = (shader) => {
    shader.uniforms.personTable = { value: table };
    shader.uniforms.partsMap = { value: parts };
    shader.vertexShader = shader.vertexShader
      .replace('#include <skinning_pars_vertex>', VERTEX_TOP)
      .replace('#include <skinnormal_vertex>', VERTEX_NORMAL)
      .replace('#include <skinning_vertex>', VERTEX_PLACE);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>${FRAGMENT_TOP}`)
      .replace('#include <map_fragment>', `#include <map_fragment>${FRAGMENT_COLOUR}`);
  };
  material.customProgramCacheKey = () => 'near person';
  return material;
}

const bone = new Matrix4();
const tint = new Color();

export class NearBatch {
  #scene: Scene;
  #most: number;
  #table: DataTexture;
  #rows: Float32Array<ArrayBuffer>;
  #used = 0;
  /** One for each look, known by its material */
  #bodies = new Map<MeshStandardMaterial, InstancedMesh>();

  constructor(scene: Scene, most: number) {
    this.#scene = scene;
    this.#most = most;
    this.#rows = new Float32Array(TABLE_WIDTH * most * 4);
    this.#table = new DataTexture(this.#rows, TABLE_WIDTH, most, RGBAFormat, FloatType);
  }

  /** Starts a new picture. */
  clear(): void {
    this.#used = 0;
    for (const body of this.#bodies.values()) body.count = 0;
  }

  add({ body }: ModelPerson, place: Matrix4, colours: PersonColours): void {
    if (this.#used >= this.#most) return;
    const row = this.#used++;
    const start = row * TABLE_WIDTH * 4;
    const { bones, boneInverses } = body.skeleton;
    boneInverses.forEach((inverse, i) => {
      const joint = bones[i];
      if (!joint) return;
      bone.multiplyMatrices(joint.matrixWorld, inverse);
      bone.toArray(this.#rows, start + i * TEXELS_PER_BONE * 4);
    });
    PAINTED.forEach((painted, i) => {
      tint.setHex(colours[COLOURED_PARTS[i] ?? 'skin']);
      tint.setRGB(tint.r / painted.r, tint.g / painted.g, tint.b / painted.b);
      tint.toArray(this.#rows, start + (COLOURS_AT + i) * 4);
    });
    const drawn = this.#bodyFor(body.geometry, body.material as MeshStandardMaterial);
    drawn.setMatrixAt(drawn.count, place);
    (drawn.geometry.getAttribute('person') as InstancedBufferAttribute).setX(drawn.count, row);
    drawn.count++;
  }

  /** Hands the new picture to the graphics card. */
  finish(): void {
    if (!this.#used) return;
    this.#table.needsUpdate = true;
    for (const body of this.#bodies.values()) {
      if (!body.count) continue;
      body.instanceMatrix.needsUpdate = true;
      body.geometry.getAttribute('person').needsUpdate = true;
    }
  }

  #bodyFor(shape: BufferGeometry, look: MeshStandardMaterial): InstancedMesh {
    const known = this.#bodies.get(look);
    if (known) return known;
    // The same data as the loaded shape, with the row of the table for each person
    const geometry = new BufferGeometry();
    geometry.setIndex(shape.index);
    for (const [name, attribute] of Object.entries(shape.attributes)) geometry.setAttribute(name, attribute);
    geometry.setAttribute('person', new InstancedBufferAttribute(new Float32Array(this.#most), 1));
    const body = new InstancedMesh(geometry, personMaterial(look, this.#table), this.#most);
    body.count = 0;
    body.frustumCulled = false;
    body.receiveShadow = true;
    this.#scene.add(body);
    this.#bodies.set(look, body);
    return body;
  }
}
