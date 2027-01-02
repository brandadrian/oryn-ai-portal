import { BoxGeometry, MeshStandardMaterial, Texture } from 'three';
import { describe, expect, it } from 'vitest';
import type { CityLook } from '../../src/content/schemas/facades';
import { createRandomFor } from '../../src/shared/random';
import type { BuildingKit } from '../../src/world/building-kit/building-kit';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { drawFacade } from '../../src/world/building-kit/facade/facade';
import type { HouseStyle } from '../../src/world/building-kit/house-style';

const LOOK: CityLook = { stainsPer10m: 2, streaks: 1, lit: 0.5, flowers: { fronts: 1, windows: 1 } };

function createPlaster(): MeshStandardMaterial {
  const map = new Texture();
  map.userData.isPlaster = true;
  return new MeshStandardMaterial({ map });
}

/** A house of 9 by 12 metres at a street */
function drawHouse(cityLook: CityLook | undefined, changes: Partial<HouseStyle> = {}) {
  const batch = new CityBatch(new BoxGeometry());
  const [plaster, stains, lit] = [1, 2, 3].map(() => new MeshStandardMaterial());
  const kit = {
    materials: { stoneWall: new MeshStandardMaterial(), lit },
    weather: cityLook && { plaster, stains },
    cityLook,
    shops: { signs: {} },
  } as unknown as BuildingKit;
  const style: HouseStyle = {
    kind: 'town',
    random: createRandomFor(7),
    wall: createPlaster(),
    stone: 0xffffff,
    beam: 0,
    axis: 2.5,
    windowWidth: 1,
    windowHeight: 1.6,
    hasHoods: false,
    hasShop: false,
    ...changes,
  };
  const wall = { from: { x: 0, z: 0 }, to: { x: 9, z: 0 }, base: 0, eave: 12, ridge: 12, isAtStreet: true };
  drawFacade(kit, batch, wall, style);
  const places = (kind: string) =>
    [...batch.parts.values()]
      .filter((part) => part.kind === kind)
      .flatMap(({ copies }) => copies.map(([matrix]) => matrix.elements.slice(12, 15)));
  const faces = (material?: MeshStandardMaterial) =>
    material && batch.faces.has(material) ? batch.trianglesOf(material)[0].length / 18 : 0;
  return { places, faces: { plaster: faces(plaster), stains: faces(stains), lit: faces(lit) } };
}

describe('houses of the building kit with traces of weather and life (FR-134)', () => {
  it('stay as they were on a phone', () => {
    const { places, faces } = drawHouse(undefined);
    expect(faces).toEqual({ plaster: 0, stains: 0, lit: 0 });
    expect(places('flowerBox')).toEqual([]);
  });

  it('get plaster, stains, flowers and light behind some windows', () => {
    const { places, faces } = drawHouse(LOOK);
    expect(faces.plaster).toBe(1);
    expect(faces.stains).toBeGreaterThan(4);
    expect(faces.lit).toBeGreaterThan(0);
    expect(places('flowerBox').length).toBeGreaterThan(0);
  });

  it('keep their windows, frames and shutters where they were', () => {
    const [before, after] = [drawHouse(undefined), drawHouse(LOOK)];
    expect(after.places('frame')).toEqual(before.places('frame'));
    const glass = (house: typeof after) => house.places('pane').length + house.places('curtain').length;
    expect(glass(after) + after.faces.lit).toBe(glass(before));
  });

  it('get no flowers when they are described by hand, and no plaster on stone', () => {
    expect(drawHouse(LOOK, { isOwn: true }).places('flowerBox')).toEqual([]);
    expect(drawHouse(LOOK, { wall: new MeshStandardMaterial() }).faces.plaster).toBe(0);
  });
});
