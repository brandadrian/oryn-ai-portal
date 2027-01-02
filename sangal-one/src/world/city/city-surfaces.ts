// Sky, paving, meadow, street and roof tiles that the whole city shares
import {
  BackSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  SphereGeometry,
  type Object3D,
  type Texture,
} from 'three';
import type { Random } from '../../shared/random';
import { addGrain, paintTexture } from '../rendering/canvas-texture';
import { createSurface } from '../rendering/materials';
import type { SurfaceMaterials } from '../rendering/surface-materials';

type LoadPicture = (name: string) => Texture;

const SKY = { radius: 870, scale: 2.6, turn: 2.6 };
/**
 * Sky, paving, meadow and roofs were painted before there were photos of them. All painted pictures share one
 * sequence of numbers, and without these they would all look different.
 */
const FORMER_NUMBERS = { beforeStreet: 80 * 272 + 32 * 25 + 2 * 512 ** 2, afterStreet: 16 ** 2 + 256 ** 2 };
const STREET_PX = 256;
/** How often the picture is repeated on the ground */
const PAVING_REPEAT = 548;
const ABBEY_REPEAT = [94, 40] as const;

function skip(random: Random, count: number): void {
  for (let i = 0; i < count; i++) random();
}

export function addSky(scene: Object3D, loadPicture: LoadPicture): Mesh<SphereGeometry, MeshBasicMaterial> {
  const material = new MeshBasicMaterial({ side: BackSide, map: loadPicture('sky'), fog: false });
  const sky = new Mesh(new SphereGeometry(SKY.radius, 48, 36), material);
  sky.receiveShadow = true;
  sky.rotation.y = SKY.turn;
  sky.scale.setScalar(SKY.scale);
  scene.add(sky);
  return sky;
}

function createStreet(random: Random): MeshStandardMaterial {
  return createSurface(
    paintTexture(STREET_PX, STREET_PX, (context, fill) => {
      fill(0, 0, STREET_PX, STREET_PX, '#686662');
      addGrain(context, 48, random);
    }),
  );
}

/** Photo with a second one that describes its bumps. */
function createPaving(
  loadPicture: LoadPicture,
  name: string,
  [across, up]: readonly [number, number],
  bumps: number,
): MeshStandardMaterial {
  const material = createSurface(loadPicture(name));
  const relief = loadPicture(`${name}-n`);
  relief.colorSpace = NoColorSpace;
  for (const texture of [material.map, relief]) texture?.repeat.set(across, up);
  material.normalMap = relief;
  material.normalScale.set(bumps, bumps);
  return material;
}

/** Flat areas lie on the ground. They are drawn a little in front of it, otherwise both would flicker. */
function drawInFront(material: MeshStandardMaterial, amount: number): void {
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = -amount;
}

export function createCitySurfaces(random: Random, loadPicture: LoadPicture): SurfaceMaterials {
  skip(random, FORMER_NUMBERS.beforeStreet);
  const street = createStreet(random);
  skip(random, FORMER_NUMBERS.afterStreet);
  const paving = createPaving(loadPicture, 'patterned_cobblestone', [PAVING_REPEAT, PAVING_REPEAT], 0.48);
  // Brighter than white, because the photos are darker than the real ground
  paving.color.setRGB(2, 2.03, 2.08);
  paving.roughness = 0.76;
  const grass = createSurface(loadPicture('leafy_grass'));
  grass.color.setRGB(0.15, 0.48, 0.07);
  const abbeyPaving = createPaving(loadPicture, 'cobblestone_square', ABBEY_REPEAT, 0.54);
  abbeyPaving.color.setRGB(1.23, 1.2, 1.16);
  const roof = createSurface(loadPicture('roof_tiles_14'), 0xdf9c7a);
  drawInFront(street, 3);
  drawInFront(grass, 3);
  drawInFront(abbeyPaving, 1);
  return { paving, abbeyPaving, grass, street, roof };
}
