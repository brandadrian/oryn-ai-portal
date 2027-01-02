// Blumenbergplatz. Drawn by world/places/blumenbergplatz/, content in content/2027/blumenbergplatz.json
import { drawBlumenbergplatz } from '../../../../world/places/blumenbergplatz/blumenbergplatz';
import { isMesh } from '../../../../world/rendering/meshes';
import { content, measured } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

export function setup(): void {
  const { S: scene, stone, street } = parts.renderer;
  // The measured ground of the city is the only mesh of paving with one corner for every grid point
  const groundMesh = scene.children
    .filter(isMesh)
    .find(
      ({ material, geometry }) =>
        material === stone && geometry.getAttribute('position').count === measured.nx * measured.nz,
    );
  const levels = drawBlumenbergplatz(
    parts.placeTools.placeTools(),
    game.batch,
    { city: measured, ground: { street, groundMesh }, scene },
    content.blumenbergplatz,
  );
  game.ground = levels.groundAt;
}
