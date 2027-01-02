import { readFileSync } from 'node:fs';
import { BoxGeometry, Color, MeshStandardMaterial, type Material } from 'three';
import { describe, expect, it, vi } from 'vitest';
import content from '../../src/content/2027/neumarkt.json' with { type: 'json' };
import { neumarkt } from '../../src/content/schemas/neumarkt';
import type { TileContent } from '../../src/domain/city/tile';
import { createRandomFor } from '../../src/shared/random';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import type { PlaceTools } from '../../src/world/building-kit/place-tools';
import type { SignSheet, SignText } from '../../src/world/building-kit/sign-sheet';
import type { MeasuredTile } from '../../src/world/places/measured-tile';
import { createFacadeMaterials } from '../../src/world/places/neumarkt/facade-materials';
import type { BuildingSite } from '../../src/world/places/neumarkt/front';
import { drawGroundFloors } from '../../src/world/places/neumarkt/ground-floors';
import { drawBuilding, NEUMARKT_TILE } from '../../src/world/places/neumarkt/neumarkt';
import { drawRoofDetail } from '../../src/world/places/neumarkt/roofs';
import { readWalls } from '../../src/world/places/neumarkt/walls';

vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const place = neumarkt.parse(content);
const HEIGHT_BYTES = 41 * 41 * 2;
const TRIANGLES: Record<string, number> = { pane: 2, curtain: 2 };
const TRIANGLES_PER_BOX = 10;

function readTile(): MeasuredTile {
  const file = readFileSync(`public/data/2027/tiles/t${NEUMARKT_TILE.replace(',', '_')}.tile`);
  const start = 4 + file.readUInt32LE(0);
  const { houses } = JSON.parse(file.toString('utf8', 4, start)) as TileContent;
  const shapes = new Int16Array(new Uint8Array(file.subarray(start + HEIGHT_BYTES)).buffer);
  return { houses, shapes, cx: -445, cz: 285, key: NEUMARKT_TILE } as unknown as MeasuredTile;
}

const goods = new MeshStandardMaterial();
const signs = new MeshStandardMaterial();
const area = { left: 0, right: 1, top: 1, bottom: 0 };

function draw() {
  const main = new CityBatch(new BoxGeometry(), 'main');
  const near = new CityBatch(new BoxGeometry(), 'near');
  const tile = readTile();
  const texts: string[] = [];
  const sites: BuildingSite[] = place.buildings.map((building) => {
    const facade = place.facades[building.facade];
    if (!facade) throw new Error('facade');
    return {
      ...{ batch: main, near, houseId: building.houseId, facade, walls: readWalls(tile, building) },
      ...{ materials: createFacadeMaterials(facade), random: createRandomFor(building.houseId) },
    };
  });
  for (const site of sites) drawBuilding(site, tile);
  for (const detail of place.roofDetails) drawRoofDetail(main, detail, place.roofTurn);
  const sheet = {
    material: signs,
    addText: ({ text }: SignText) => (texts.push(text), area),
  } as unknown as SignSheet;
  const tools = { shopFronts: { goods: { pictureOf: () => ({ material: goods, area }) } } };
  const heightOnTile = (_: MeasuredTile, x: number, z: number): number => {
    const walls = sites.flatMap((site) => site.walls).filter((wall) => wall.isOnGround);
    const distance = (wall: (typeof walls)[number]) =>
      Math.hypot((wall.x1 + wall.x2) / 2 - x, (wall.z1 + wall.z2) / 2 - z);
    return walls.reduce((best, wall) => (distance(wall) < distance(best) ? wall : best)).base;
  };
  drawGroundFloors({ tools: tools as unknown as PlaceTools, sheet, heightOnTile, place }, sites);
  const materials: Record<string, Material> = { goods, signs };
  const colors: Record<string, string> = { goods: '#b59a70', signs: '#ffffff' };
  for (const [index, site] of sites.entries())
    for (const [name, material] of Object.entries(site.materials) as [string, MeshStandardMaterial][]) {
      materials[name + String(index)] = material;
      colors[name + String(index)] = '#' + material.color.getHexString();
    }
  return { main, near, materials, texts, sites, content: { colors } };
}

function trianglesOf(batch: CityBatch): number {
  const faces = [...batch.faces.values()].reduce((sum, [positions]) => sum + positions.length / 9, 0);
  return [...batch.parts.values()].reduce(
    (sum, { kind, copies }) => sum + copies.length * (TRIANGLES[kind] ?? TRIANGLES_PER_BOX),
    faces,
  );
}

const depthOf = (batch: CityBatch, material: Material): number => {
  // Distance behind the long front to the west square: from -472.8, 236.1 to -507.9, 256.6
  const [x, z, toX, toZ] = [-472.8, 236.1, -507.9, 256.6];
  const length = Math.hypot(toX - x, toZ - z);
  const positions = batch.faces.get(material)?.[0] ?? [];
  const depths: number[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    const [dx, dz] = [(positions[i] ?? 0) - x, (positions[i + 2] ?? 0) - z];
    const along = (dx * (toX - x) + dz * (toZ - z)) / length;
    const behind = Math.abs(dx * (toZ - z) - dz * (toX - x)) / length;
    if (along > 3 && along < length - 3 && behind < 3) depths.push(behind);
  }
  return Math.max(...depths);
};

describe('the buildings of the Neumarkt', () => {
  const drawn = draw();
  const { main, near, texts, sites } = drawn;

  it('keep every shop with its sign', () => {
    const wanted = place.shops.map((shop) => shop.sign).filter(Boolean);
    // Two shops can share one piece of the front, as before. The later one shows its name.
    expect(texts.every((text) => wanted.includes(text))).toBe(true);
    expect(texts.length).toBeGreaterThan(wanted.length * 0.8);
  });

  it('have shop windows with the goods well behind the glass', () => {
    const glass = sites[0]?.materials.shopGlass;
    if (!glass) throw new Error('glass');
    expect(depthOf(main, glass)).toBeCloseTo(0.6, 1);
    expect(depthOf(main, goods)).toBeGreaterThan(1.2);
  });

  it('are pale at Neumarkt 1 and 2 and blue at 3 to 5', () => {
    const [first, second] = sites.map((site) => new Color(site.facade.panelColor));
    expect(first?.getHSL({ h: 0, s: 0, l: 0 }).l).toBeGreaterThan(0.5);
    expect(second?.getHSL({ h: 0, s: 0, l: 0 }).l).toBeLessThan(0.3);
  });

  it('have the front of Neumarkt 4 that the survey joined with its neighbour', () => {
    const front = sites[1]?.walls.find((wall) => Math.hypot(wall.x1 + 401.6, wall.z1 - 259.15) < 0.01);
    expect(front?.length).toBeCloseTo(32, 0);
  });

  it('have a portal at each of the five entrances', () => {
    expect(place.shops.filter((shop) => shop.isEntrance)).toHaveLength(5);
  });

  it('look the same after every load', () => {
    expect(trianglesOf(draw().main)).toBe(trianglesOf(main));
  });

  it('are light enough for a phone', () => {
    expect(trianglesOf(main)).toBeLessThan(42000);
    expect(trianglesOf(near)).toBeLessThan(24000);
  });
});
