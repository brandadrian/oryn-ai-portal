// Landmarks in the west, north and east. Drawn by world/places/landmarks/, content in content/2027/landmarks.json
import type { Group } from 'three';
import type { CityBatch } from '../../../../world/building-kit/city-batch';
import { setUpLandmarks } from '../../../../world/places/landmarks/landmarks';
import { content, measured } from '../../core/loaded-data';
import { parts } from '../../parts';

function addToCore(name: string, draw: (group: Group, batch: CityBatch) => void): void {
  const block = parts.districtBuild.collect(name, draw);
  parts.renderer.S.add(block);
  parts.districts.coreParts.push(block);
}

export function setup(): void {
  const { house } = content.landmarks.tonhalle;
  setUpLandmarks(parts.placeTools.placeTools(), parts.placeDistricts.placeDistricts(), content.landmarks, {
    isHandBuilt: house in parts.marketHouses.ownFacades,
    walls: measured.houses.filter(([id]) => id === house).flatMap((entry) => entry[6]),
    addToCore,
  });
}
