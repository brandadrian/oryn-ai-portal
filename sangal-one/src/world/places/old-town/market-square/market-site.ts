import {
  CylinderGeometry,
  DoubleSide,
  MeshStandardMaterial,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';
import type { Position } from '../../../../shared/geometry';
import type { CityBatch } from '../../../building-kit/city-batch';
import type { PlaceTools } from '../../../building-kit/place-tools';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import { ArchShapes } from './arch-shapes';
import { Lumps } from './lumps';
import type { MarketCity } from './market-city';

/** Bodies one metre wide and high that the market square uses many times */
export interface MarketBodies {
  cylinder: BufferGeometry;
  /** Cylinder with six sides for rods */
  thin: BufferGeometry;
  ring: BufferGeometry;
  /** Truncated pyramid with a base of one metre and a top of `top` metres */
  stump: (top: number) => BufferGeometry;
}

export interface MarketGlass {
  /** Clear glass that shows what is behind it */
  clear: MeshStandardMaterial;
  /** Window glass of arches */
  arch: Material;
  /** Dark inside of openings */
  gloom: MeshStandardMaterial;
}

/** Everything the places of the market square share */
export interface MarketSite {
  tools: PlaceTools;
  batch: CityBatch;
  scene: Object3D;
  city: MarketCity;
  lumps: Lumps;
  arches: ArchShapes;
  bodies: MarketBodies;
  glass: MarketGlass;
}

function flatShaded(geometry: BufferGeometry): BufferGeometry {
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

function createBodies(): MarketBodies {
  const stumps = new Map<number, BufferGeometry>();
  return {
    cylinder: new CylinderGeometry(0.5, 0.5, 1, 12),
    thin: new CylinderGeometry(0.5, 0.5, 1, 6),
    ring: new TorusGeometry(0.4, 0.1, 6, 14),
    stump: (top) => {
      let stump = stumps.get(top);
      if (!stump) {
        stump = flatShaded(new CylinderGeometry(0.7071 * top, 0.7071, 1, 4).rotateY(Math.PI / 4));
        stumps.set(top, stump);
      }
      return stump;
    },
  };
}

function createGlass(tools: PlaceTools): MarketGlass {
  const clear = new MeshStandardMaterial({
    color: 0xd2e3da,
    transparent: true,
    opacity: 0.5,
    roughness: 0.2,
    side: DoubleSide,
    depthWrite: false,
  });
  clear.userData.placed = true;
  const arch = tools.kit.materials.pane.clone();
  const gloom = createPlacedSurface(null, 0x3a3632);
  arch.userData.placed = true;
  return { clear, arch, gloom };
}

export function createMarketSite(
  tools: PlaceTools,
  batch: CityBatch,
  scene: Object3D,
  city: MarketCity,
): MarketSite {
  const bodies = createBodies();
  return {
    tools,
    batch,
    scene,
    city,
    lumps: new Lumps(bodies.thin),
    arches: new ArchShapes(),
    bodies,
    glass: createGlass(tools),
  };
}

/** Letters on a clear picture, 128 pixels high */
export function createLetters(
  text: string,
  color: string,
  font = 'bold 88px Georgia',
  width = 512,
): MeshStandardMaterial {
  const material = createPlacedSurface(
    paintTexture(width, 128, (context) => {
      context.clearRect(0, 0, width, 128);
      context.fillStyle = color;
      context.font = font;
      context.textAlign = 'center';
      context.fillText(text, width / 2, 92, width - 10);
    }),
  );
  material.alphaTest = 0.45;
  return material;
}

/** Removes the triangles of the measured city where a built part takes their place */
export function carve(
  batch: CityBatch,
  material: Material,
  isReplaced: (corners: Position[]) => boolean,
): void {
  const triangles = batch.faces.get(material);
  if (!triangles) return;
  const [positions, uvs] = triangles;
  const keptPositions: number[] = [];
  const keptUvs: number[] = [];
  for (let i = 0, uv = 0; i < positions.length; i += 9, uv += 6)
    if (!isReplaced([0, 3, 6].map((j) => positions.slice(i + j, i + j + 3) as unknown as Position))) {
      for (let j = 0; j < 9; j++) keptPositions.push(positions[i + j] ?? 0);
      for (let j = 0; j < 6; j++) keptUvs.push(uvs[uv + j] ?? 0);
    }
  triangles[0] = keptPositions;
  triangles[1] = keptUvs;
}
