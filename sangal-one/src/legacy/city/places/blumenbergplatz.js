// SANGAL ONE · Blumenbergplatz. Drawn by world/places/blumenbergplatz/, content in content/2027/blumenbergplatz.json
import { parts } from '../../parts.js';
import { game } from '../../core/state.js';
import { content, measured } from '../../core/loaded-data.js';
import { drawBlumenbergplatz } from '../../../world/places/blumenbergplatz/blumenbergplatz';

export function setup() {
  // The measured ground of the city is the only mesh of paving with one corner for every grid point
  const groundMesh = parts.renderer.S.children.find(
    (child) =>
      child.isMesh &&
      child.material === parts.renderer.stone &&
      child.geometry.attributes.position.count === measured.nx * measured.nz,
  );
  const levels = drawBlumenbergplatz(
    parts.placeTools.placeTools(),
    game.batch,
    { city: measured, ground: { street: parts.renderer.street, groundMesh }, scene: parts.renderer.S },
    content.blumenbergplatz,
  );
  game.ground = levels.groundAt;
}
