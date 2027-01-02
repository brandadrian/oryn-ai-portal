// Valley station of the Mühleggbahn. Drawn by world/places/muehlegg/, content in content/2027/muehlegg.json
import { setUpMuehlegg } from '../../../../world/places/muehlegg/muehlegg';
import type { CarMaterials } from '../../../../world/places/muehlegg/materials';
import { createSouthKit } from '../../../../world/places/muehlegg/south-kit';
import { content } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

/** The car of the funicular, which parts/traffic/funicular.ts moves, is painted with these */
export let carMaterials: CarMaterials;

export function setup(): void {
  carMaterials = setUpMuehlegg(
    parts.placeTools.placeTools(),
    parts.placeDistricts.placeDistricts(),
    content.muehlegg,
    createSouthKit(parts.south.south, () => game.batch),
  );
}
