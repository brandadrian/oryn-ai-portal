// SANGAL ONE · Talstation der Mühleggbahn: Anschluss an world/places/muehlegg/
import { content } from '../../core/loaded-data.js';
import { setUpMuehlegg } from '../../../world/places/muehlegg/muehlegg';
import { placeDistricts } from '../place-districts.js';
import { placeTools } from '../place-tools.js';
import { SOUTH } from './south.js';

export function setup() {
  setUpMuehlegg(placeTools(), placeDistricts(), content.muehlegg, SOUTH);
}
