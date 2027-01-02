import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial, type Material } from 'three';
import type { Random } from '../../shared/random';
import { paintTexture, type Fill } from '../rendering/canvas-texture';

/** The materials of track, platforms and tunnel mouths */
export interface RailMaterials {
  bed: Material;
  iron: MeshStandardMaterial;
  inlay: MeshStandardMaterial;
  pane: Material;
  night: Material;
}

/** What the materials need from the renderer */
export interface RailPaint {
  /** Adds grit to the material */
  grit: (material: MeshStandardMaterial) => MeshStandardMaterial;
  random: Random;
}

const SLEEPERS = [20, 84] as const;

/** Gravel with sleepers on a picture of 256 by 128 pixels. The random numbers are drawn in the old order. */
function paintBed(fill: Fill, random: Random): void {
  fill(0, 0, 256, 128, '#8a837a');
  for (let i = 0; i < 1500; i++) {
    const shade = (92 + random() * 88) | 0;
    fill(
      random() * 256,
      random() * 128,
      2 + random() * 3,
      2 + random() * 3,
      `rgb(${shade},${shade - 5},${shade - 12})`,
    );
  }
  for (const y of SLEEPERS) {
    fill(66, y - 1, 124, 25, '#4f4941');
    fill(68, y, 120, 21, '#aaa79f');
    fill(68, y, 120, 4, '#c2bfb6');
    fill(90, y + 4, 10, 12, '#55504a');
    fill(156, y + 4, 10, 12, '#55504a');
  }
}

export function createRailMaterials(paint: RailPaint): RailMaterials {
  const bed = paint.grit(
    new MeshStandardMaterial({
      side: DoubleSide,
      roughness: 1,
      map: paintTexture(256, 128, (_context, fill) => {
        paintBed(fill, paint.random);
      }),
    }),
  );
  const iron = new MeshStandardMaterial({
    vertexColors: true,
    side: DoubleSide,
    roughness: 0.55,
    metalness: 0.15,
  });
  const inlay = iron.clone();
  inlay.polygonOffset = true;
  inlay.polygonOffsetFactor = inlay.polygonOffsetUnits = -7;
  const pane = new MeshStandardMaterial({
    color: 0xbfd3d6,
    transparent: true,
    opacity: 0.35,
    roughness: 0.2,
    side: DoubleSide,
    depthWrite: false,
  });
  return { bed, iron, inlay, pane, night: new MeshBasicMaterial({ color: 0x0b0d0e }) };
}
