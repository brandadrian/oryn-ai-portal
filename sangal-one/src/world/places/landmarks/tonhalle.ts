import type { Group } from 'three';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { MeasuredWall } from '../old-town/measured-city';
import { ColoredFaces } from '../place-kit/colored-faces';
import { PlaceWall } from '../place-kit/place-wall';
import { Facade } from './facade';
import type { LandmarkMaterials } from './materials';
import type { CitySite } from './site';
import { drawRotunda } from './tonhalle-bay';
import { drawHallWall } from './tonhalle-walls';

/** What the old town offers for the hall, which stands inside it */
export interface OldTownHall {
  /** True if the old town leaves its standard facade away */
  isHandBuilt: boolean;
  walls: readonly MeasuredWall[];
  /** Builds a block of its own that belongs to the core of the city */
  addToCore: (name: string, draw: (group: Group, batch: CityBatch) => void) => void;
}

const wallOf = ([x, z, toX, toZ, base, eave, ridge, isStreet, isRaised]: MeasuredWall): PlaceWall =>
  new PlaceWall({
    from: { x, z },
    to: { x: toX, z: toZ },
    base,
    eave,
    ridge,
    isStreet: Boolean(isStreet),
    isRaised: Boolean(isRaised),
  });

/** Tonhalle of 1909: bright concert hall with a round entrance bay and large arched windows */
export function drawTonhalle(tools: PlaceTools, materials: LandmarkMaterials, hall: OldTownHall): void {
  hall.addToCore('tonhalle', (group, batch) => {
    const faces = new ColoredFaces();
    const site: CitySite = { tools, batch, faces, materials };
    for (const row of hall.walls) drawHallWall(new Facade(wallOf(row), site), site);
    drawRotunda(site);
    // Ridge turret
    batch.part('part', [214.5, 15.4, -352], [1.4, 2, 1.4], 0.68, 0x4a4f52);
    batch.part('hip', [214.5, 16.3, -352], [1.6, 1.3, 1.6], 0.68, 0x3f4447);
    faces.addTo(group, false);
  });
}
