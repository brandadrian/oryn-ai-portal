import type { MeshStandardMaterial } from 'three';
import type { EspenmoosContent } from '../../../content/schemas/espenmoos';
import type { Point } from '../../../shared/geometry';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { Districts } from '../place-kit/district-tile';
import { setHouseLooks } from '../place-kit/house-looks';
import { drawClubhouse } from './clubhouse';
import { drawFences } from './fences';
import { drawMast } from './floodlights';
import { drawGoals } from './goals';
import { layPitch } from './pitch-ground';
import { createPitchSurface } from './pitch-picture';
import { createScoreSurface, drawScoreboard } from './scoreboard';
import { block, type Ground } from './site';
import { drawFrame } from './stand-frame';
import { createStandMaterials, type StandMaterials } from './stand-materials';
import { drawRoof } from './stand-roof';
import { drawSeats } from './stand-seats';
import { StandShape } from './stand-shape';

/** Both pitches lie across these tiles */
const PITCH_TILES = ['8,-6', '9,-6'];
const MAIN_TILE = '9,-6';

/** Round obstacle on the ground */
type Obstacle = Point & { radius: number };

class Espenmoos {
  readonly #tools: PlaceTools;
  readonly #content: EspenmoosContent;
  readonly #materials: StandMaterials;
  readonly #shape: StandShape;
  #pitches: MeshStandardMaterial[] | undefined;
  #score: MeshStandardMaterial | undefined;

  constructor(tools: PlaceTools, content: EspenmoosContent) {
    this.#tools = tools;
    this.#content = content;
    this.#shape = new StandShape(content.stand);
    this.#materials = createStandMaterials(tools.kit, tools.random);
  }

  layPitches({ tile, districts }: Ground): void {
    const { pitches } = this.#content;
    this.#pitches ??= pitches.map((pitch) =>
      createPitchSurface(pitch, this.#tools.random, this.#tools.hasLargePictures),
    );
    this.#pitches.forEach((surface, i) => {
      const pitch = pitches[i];
      if (pitch) layPitch(tile, pitch, surface, (x, z) => districts.tileHeight(tile, x, z));
    });
  }

  draw(ground: Ground, obstacles: () => readonly Obstacle[]): void {
    const { pitches, floodlights, scoreboard } = this.#content;
    const [lawn, artificial] = pitches;
    drawRoof(ground, this.#shape, this.#materials);
    const rows = drawSeats(ground, this.#shape, this.#materials);
    drawFrame(ground, this.#shape, rows);
    for (const { x, z, radius } of obstacles()) block(ground, x, z, radius);
    drawGoals(ground, pitches, this.#materials.net);
    drawFences(ground, pitches, this.#materials);
    for (const mast of floodlights)
      drawMast(ground, mast, mast.pitch === 'lawn' ? lawn.centre : artificial.centre);
    drawClubhouse(ground);
    this.#score ??= createScoreSurface(scoreboard);
    drawScoreboard(ground, lawn, this.#score);
  }
}

/** Former stadium, today a sports ground: main stand with arched roof, both pitches, floodlights and nets. */
export function setUpEspenmoos(
  tools: PlaceTools,
  districts: Districts,
  content: EspenmoosContent,
  obstacles: () => readonly Obstacle[],
): void {
  setHouseLooks(districts.houseLooks, content.houseLooks);
  const espenmoos = new Espenmoos(tools, content);
  for (const key of PITCH_TILES)
    districts.onTile(key, (tile, _group, batch) => {
      espenmoos.layPitches({ tools, districts, tile, batch });
    });
  districts.onTile(MAIN_TILE, (tile, _group, batch) => {
    espenmoos.draw({ tools, districts, tile, batch }, obstacles);
  });
}
