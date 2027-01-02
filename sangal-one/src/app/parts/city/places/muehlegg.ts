// Valley station of the Mühleggbahn. Drawn by world/places/muehlegg/, content in content/2027/muehlegg.json
import { setUpMuehlegg } from '../../../../world/places/muehlegg/muehlegg';
import { createSouthKit } from '../../../../world/places/muehlegg/south-kit';
import { content } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

export function setup(): void {
  setUpMuehlegg(
    parts.placeTools.placeTools(),
    parts.placeDistricts.placeDistricts(),
    content.muehlegg,
    createSouthKit(parts.south.south, () => game.batch),
  );
}
