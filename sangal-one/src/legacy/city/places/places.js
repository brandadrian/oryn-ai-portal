// SANGAL ONE · Wahrzeichen im Westen, Norden und Osten: Anschluss an world/places/landmarks/
import { parts } from '../../parts.js';
import { content, measured } from '../../core/loaded-data.js';
import { setUpLandmarks } from '../../../world/places/landmarks/landmarks';

const addToCore = (name, draw) => {
  const block = parts.districtBuild.collect(name, draw);
  parts.renderer.S.add(block);
  parts.districts.coreParts.push(block);
};

export function setup() {
  const { house } = content.landmarks.tonhalle;
  setUpLandmarks(parts.placeTools.placeTools(), parts.placeDistricts.placeDistricts(), content.landmarks, {
    isHandBuilt: !!parts.marketHouses.HAND[house],
    walls: measured.houses.filter((entry) => entry[0] == house).flatMap((entry) => entry[6]),
    addToCore,
  });
}
