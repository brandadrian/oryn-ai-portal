import { DoubleSide, MeshStandardMaterial, type Texture } from 'three';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';

const PODIUM_SPOTS = ['#2b3c48', '#8fa6b8', '#a08a58', '#31402c'];

/** Town hall: dark podium with reflections */
const paintPodium = (random: Random): Texture =>
  paintTexture(512, 256, (context, fill) => {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#5f7d9c');
    gradient.addColorStop(0.4, '#8a98a0');
    gradient.addColorStop(0.62, '#4a4a3c');
    gradient.addColorStop(1, '#1b2023');
    fill(0, 0, 512, 256, gradient);
    for (let spot = 0; spot < 24; spot++) {
      context.fillStyle = `${PODIUM_SPOTS[spot % 4] ?? ''}66`;
      fill(random() * 512, 30 + random() * 130, 20 + random() * 60, 20 + random() * 50, context.fillStyle);
    }
    for (const y of [0, 62, 124, 186]) fill(0, y, 512, 9, '#14181b');
    for (let bar = 0; bar < 16; bar++) {
      fill(bar * 32, 0, 4, 256, '#14181b');
      fill(bar * 32 + 4, 0, 2, 256, '#7f8d98');
    }
  });

const SKY: [string, number][] = [
  ['#86a8cc', 0],
  ['#5f86b4', 0.3],
  ['#a9bfd2', 0.44],
  ['#40566a', 0.58],
  ['#26382f', 0.68],
  ['#1d2a26', 1],
];
const HILL = ['#3c5a30', '#2c4428', '#4e6a3a', '#8a7558'];
const PANE_PX = 39.4;

function paintReflections(context: Context, fill: Fill, random: Random): void {
  for (let light = 0; light < 26; light++) {
    const x = random() * 512;
    const y = 150 + random() * 330;
    const radius = 30 + random() * 70;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, '#ffffff3c');
    gradient.addColorStop(1, '#ffffff00');
    fill(x - radius, y - radius, 2 * radius, 2 * radius, gradient);
  }
  for (let tree = 0; tree < 60; tree++) {
    context.fillStyle = `${HILL[tree % 4] ?? ''}aa`;
    context.beginPath();
    context.ellipse(random() * 512, 640 + random() * 200, 12 + random() * 26, 10 + random() * 18, 0, 0, 7);
    context.fill();
  }
}

/**
 * Town hall: dark grid of glass that mirrors the sky and the Rosenberg. Half as fine as it is drawn:
 * close by, the joints are bodies, and the smaller picture saves 2 MB.
 */
const paintTowerGlass = (random: Random): Texture =>
  paintTexture(256, 512, (context, fill) => {
    context.scale(0.5, 0.5);
    const gradient = context.createLinearGradient(0, 0, 0, 1024);
    SKY.forEach(([color, at]) => {
      gradient.addColorStop(at, color);
    });
    fill(0, 0, 512, 1024, gradient);
    paintReflections(context, fill, random);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 13; i++)
        fill(i * PANE_PX, j * 64, PANE_PX, 64, random() < 0.5 ? '#00000018' : '#ffffff0d');
    for (let j = 0; j < 16; j++) {
      fill(0, j * 64, 512, 5, '#171c22');
      fill(0, j * 64 + 44, 512, 2, '#1b2229');
    }
    for (let i = 0; i <= 13; i++) {
      fill(i * PANE_PX - 3, 0, 5, 1024, '#12161b');
      fill(i * PANE_PX + 2, 0, 2, 1024, '#8795a3');
    }
  });

/** College: light grid with square windows */
const paintCollegeGrid = (random: Random): Texture =>
  paintTexture(256, 256, (context, fill) => {
    fill(0, 0, 256, 256, '#cfc5b1');
    addGrain(context, 14, random);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const x = i * 128 + 22;
        const y = j * 128 + 24;
        fill(x - 7, y - 7, 98, 98, '#b5a98f');
        const gradient = context.createLinearGradient(x, y, x + 84, y + 84);
        gradient.addColorStop(0, '#8ba0aa');
        gradient.addColorStop(0.5, (i + j) % 2 ? '#4c5a61' : '#c0a566');
        gradient.addColorStop(1, '#323c42');
        fill(x, y, 84, 84, gradient);
        fill(x + 54, y, 4, 84, '#8d7c58');
        fill(x, y, 84, 5, '#6d6350');
      }
  });

/** Frosted glass of the arrival hall */
const paintFrostedGlass = (): Texture =>
  paintTexture(256, 256, (context, fill) => {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#dbe9e9');
    gradient.addColorStop(1, '#b6cccd');
    fill(0, 0, 256, 256, gradient);
    for (let y = 0; y < 256; y += 5) fill(0, y, 256, 1, '#ffffff3a');
    fill(0, 0, 256, 5, '#f0f8f6');
    fill(0, 0, 5, 256, '#f0f8f6');
    fill(6, 0, 4, 256, '#86a5a3');
    fill(0, 6, 256, 4, '#86a5a3');
  });

const paintRoofGlass = (random: Random): Texture =>
  paintTexture(128, 128, (context, fill) => {
    fill(0, 0, 128, 128, '#dbe7e0');
    addGrain(context, 8, random);
    fill(0, 0, 8, 128, '#b3bbbb');
    fill(64, 0, 4, 128, '#c3caca');
  });

const paintHallRoof = (random: Random): Texture =>
  paintTexture(128, 128, (context, fill) => {
    fill(0, 0, 128, 128, '#64645c');
    for (let i = 0; i < 128; i += 8) {
      fill(i, 0, 3, 128, '#5d5c55');
      fill(i + 3, 0, 1, 128, '#918f85');
    }
    addGrain(context, 22, random);
  });

const paintSkylight = (): Texture =>
  paintTexture(64, 64, (_context, fill) => {
    fill(0, 0, 64, 64, '#dfe8ea');
    fill(0, 0, 5, 64, '#6d6a63');
    fill(0, 0, 64, 3, '#8a8d8b');
  });

export interface GlassMaterials {
  darkPodium: MeshStandardMaterial;
  towerGlass: MeshStandardMaterial;
  collegeGrid: MeshStandardMaterial;
  frostedGlass: MeshStandardMaterial;
  clearGlass: MeshStandardMaterial;
  roofGlass: MeshStandardMaterial;
  hallRoof: MeshStandardMaterial;
  skylight: MeshStandardMaterial;
}

/** Glass, grids and roofs of the halls, in the order of the random numbers */
export function createGlassMaterials(random: Random): GlassMaterials {
  const darkPodium = new MeshStandardMaterial({
    side: DoubleSide,
    roughness: 0.12,
    metalness: 0.25,
    map: paintPodium(random),
  });
  const towerGlass = new MeshStandardMaterial({
    side: DoubleSide,
    roughness: 0.08,
    metalness: 0.35,
    map: paintTowerGlass(random),
  });
  const collegeGrid = createSurface(paintCollegeGrid(random));
  const frostedGlass = new MeshStandardMaterial({
    side: DoubleSide,
    roughness: 0.3,
    emissive: 0x9fc0bd,
    emissiveIntensity: 0.16,
    map: paintFrostedGlass(),
  });
  const clearGlass = new MeshStandardMaterial({
    color: 0xc4dadb,
    transparent: true,
    opacity: 0.38,
    roughness: 0.15,
    side: DoubleSide,
    depthWrite: false,
  });
  const roofGlass = createSurface(paintRoofGlass(random));
  // Milky glass lets the daylight through, seen from below too
  roofGlass.emissive.set(0xcfe0d4);
  roofGlass.emissiveIntensity = 0.25;
  const hallRoof = createSurface(paintHallRoof(random));
  return {
    darkPodium,
    towerGlass,
    collegeGrid,
    frostedGlass,
    clearGlass,
    roofGlass,
    hallRoof,
    skylight: createSurface(paintSkylight()),
  };
}
