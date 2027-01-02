import type { BufferGeometry } from 'three';
import type { UniversityContent } from '../../../content/schemas/university';
import type { PlaceTools } from '../../building-kit/place-tools';
import { ColoredFaces } from '../place-kit/colored-faces';
import type { Districts, Solid } from '../place-kit/district-tile';
import { hexNumber } from '../place-kit/house-looks';
import { createWing } from './art';
import { Bicycles } from './bicycles';
import { campusAt, CAMPUS_TURN, solidOf, type CampusArea } from './campus';
import { drawStairs } from './stairs';
import { drawEntrance, drawLibrary } from './street';
import { drawTerrace, PARAPETS, PLANTERS, POND } from './terrace';
import { drawBeech, drawSequoia } from './trees';
import { createUniversityMaterials, drawSign, type UniversityMaterials } from './university-materials';
import type { UniversitySite } from './university-site';

const TILES = ['0,-2', '1,-2', '0,-3', '1,-3'];

/** Obstacles of the terrace: every tile knows all of them, only its own are asked for */
function campusSolids(): Solid[] {
  const [u0, u1, v0, v1] = POND;
  const pond: CampusArea = [u0 - 0.4, u1 + 0.4, v0 - 0.4, v1 + 0.4];
  return [...PARAPETS, ...PLANTERS, pond].map(solidOf);
}

/** Asphalt between the houses, the park stays grass */
function paintAsphalt(districts: Districts): void {
  districts.onGround((tile, context, phase) => {
    if (phase !== 0 || !['0,-2', '1,-2'].includes(tile.key)) return;
    context.fillStyle = '#86847f';
    context.beginPath();
    for (const [x, z] of [
      [-236, -779],
      [-209, -747],
      [-191, -735.5],
      [-172, -757.5],
      campusAt(-29, 16.8),
      campusAt(18.6, 16.8),
      campusAt(18.6, 8),
      campusAt(8, -10),
      [-214, -789],
    ] as const)
      context.lineTo(x - tile.cx, z - tile.cz);
    context.closePath();
    context.fill();
  });
}

/** What is shared by all tiles of the campus */
class Campus {
  readonly bicycles = new Bicycles();
  readonly wing: BufferGeometry = createWing();
  readonly #tools: PlaceTools;
  readonly #districts: Districts;
  readonly #rows: UniversityContent['signs'];
  #materials: UniversityMaterials | undefined;

  constructor(tools: PlaceTools, districts: Districts, content: UniversityContent) {
    this.#tools = tools;
    this.#districts = districts;
    this.#rows = content.signs;
  }

  /** Draws on a tile with its faces, which are added to the group at the end */
  onTile(key: string, draw: (site: UniversitySite) => void): void {
    this.#districts.onTile(key, (tile, group, batch) => {
      this.#materials ??= createUniversityMaterials(this.#tools.random, this.#rows);
      const materials = this.#materials;
      const faces = new ColoredFaces();
      draw({
        tools: this.#tools,
        tile,
        group,
        batch,
        faces,
        materials,
        trees: this.#districts.trees(),
        bicycles: this.bicycles,
        wing: this.wing,
        sign: (row, place) => {
          drawSign(faces, { signs: materials.signs, rows: this.#rows.length }, row, place);
        },
      });
      faces.addTo(group);
    });
  }
}

/** University on the Rosenberg: terrace, park, stairs, art, signs, bicycles and the bus stop. */
export function setUpUniversity(tools: PlaceTools, districts: Districts, content: UniversityContent): void {
  for (const { house, roof } of content.houseLooks) {
    const look = districts.houseLooks[house];
    if (look && roof) look.roof = hexNumber(roof);
  }
  const campus = new Campus(tools, districts, content);
  const solids = campusSolids();
  for (const key of TILES)
    districts.onTile(key, (tile) => {
      tile.solids.push(...solids);
    });
  paintAsphalt(districts);
  for (const key of TILES)
    districts.onTile(key, (tile, _group, batch) => {
      drawStairs(districts, tile, batch);
    });
  campus.onTile('0,-2', (site) => {
    drawTerrace(site, content);
    drawEntrance(site);
    site.bicycles.drawRack(site, [-209.9, -777.5, CAMPUS_TURN + Math.PI / 2], 16, 0.75);
    site.bicycles.drawRack(site, [-201.8, -770.8, CAMPUS_TURN + Math.PI / 2], 16, 0.6);
  });
  campus.onTile('1,-2', drawSequoia);
  // The beech draws no faces, its materials are painted with the first tile that needs them
  districts.onTile('1,-3', (tile, group, batch) => {
    drawBeech({ tools, tile, group, batch, trees: districts.trees() });
  });
  campus.onTile('0,-3', (site) => {
    drawLibrary(site, content.benches);
  });
}
