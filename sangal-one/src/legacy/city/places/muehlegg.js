// SANGAL ONE · Talstation der Mühleggbahn: Anschluss an world/places/muehlegg/
import { parts } from '../../parts.js';
import { content } from '../../core/loaded-data.js';
import { setUpMuehlegg } from '../../../world/places/muehlegg/muehlegg';

export function setup() {
  setUpMuehlegg(
    parts.placeTools.placeTools(),
    parts.placeDistricts.placeDistricts(),
    content.muehlegg,
    parts.south.SOUTH,
  );
}
