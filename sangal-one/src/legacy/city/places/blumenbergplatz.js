// SANGAL ONE · Blumenbergplatz. Drawn by world/places/blumenbergplatz/, content in content/2027/blumenbergplatz.json
import { game } from '../../core/state.js';
import { content, measured } from '../../core/loaded-data.js';
import { S, stone, street } from '../../core/renderer.js';
import { placeTools } from '../place-tools.js';
import { drawBlumenbergplatz } from '../../../world/places/blumenbergplatz/blumenbergplatz';

export function setup() {
  // The measured ground of the city is the only mesh of paving with one corner for every grid point
  const groundMesh = S.children.find(
    (child) =>
      child.isMesh &&
      child.material === stone &&
      child.geometry.attributes.position.count === measured.nx * measured.nz,
  );
  const levels = drawBlumenbergplatz(
    placeTools(),
    game.batch,
    { city: measured, ground: { street, groundMesh }, scene: S },
    content.blumenbergplatz,
  );
  game.ground = levels.groundAt;
}
