import type { Group } from 'three';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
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
  /** Measured walls: from x, z, to x, z, base, eave, ridge, on a street, raised */
  walls: readonly (readonly number[])[];
  /** Builds a block of its own that belongs to the core of the city */
  addToCore: (name: string, draw: (group: Group, batch: CityBatch) => void) => void;
}

const wallOf = (row: readonly number[]): PlaceWall =>
  new PlaceWall({
    from: { x: row[0] ?? 0, z: row[1] ?? 0 },
    to: { x: row[2] ?? 0, z: row[3] ?? 0 },
    base: row[4] ?? 0,
    eave: row[5] ?? 0,
    ridge: row[6] ?? 0,
    isStreet: !!row[7],
    isRaised: !!row[8],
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
