// SANGAL ONE · Wahrzeichen im Westen, Norden und Osten: Anschluss an world/places/landmarks/
import { content, measured } from '../../core/loaded-data.js';
import { S } from '../../core/renderer.js';
import { setUpLandmarks } from '../../../world/places/landmarks/landmarks';
import { collect } from '../district-build.js';
import { coreParts } from '../districts.js';
import { HAND } from '../old-town/market-houses.js';
import { placeDistricts } from '../place-districts.js';
import { placeTools } from '../place-tools.js';

const addToCore = (name, draw) => {
  const block = collect(name, draw);
  S.add(block);
  coreParts.push(block);
};

export function setup() {
  const { house } = content.landmarks.tonhalle;
  setUpLandmarks(placeTools(), placeDistricts(), content.landmarks, {
    isHandBuilt: !!HAND[house],
    walls: measured.houses.filter((entry) => entry[0] == house).flatMap((entry) => entry[6]),
    addToCore,
  });
}
