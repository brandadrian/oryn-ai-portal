// What stands on the light square: benches, bins, slim lamps, an info stele, a stall and the pits of the trees
import type { StationContent } from '../../../content/schemas/station';
import { isInOutline } from '../../../shared/geometry';
import { drawMarketStall } from './market-stall';
import { signPart } from './platform-pictures';
import { drawBench } from './platform-things';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { ThingPlace } from './thing-place';

type Kind = StationContent['squareThings'][number]['kind'];

const TUBE = 0x9aa3a6;
const LIGHT = 0xf6eed6;
const STEEL = 0x8b9294;
const DARK = 0x2b2f31;
const RUST = 0x8c2f2a;
const SOIL = 0x4c3f33;
const PIT_M = 1.5;
/** What stands on the ground is in the way, with these radii */
const OBSTACLE_M: Record<Kind, number> = { bench: 0.6, litter: 0.3, lamp: 0.25, stele: 0.45, stall: 1.15 };

const DRAW: Record<Kind, (place: ThingPlace) => void> = {
  bench: drawBench,
  stall: drawMarketStall,
  litter(place) {
    place.cylinder([0, 0.45, 0], [0.4, 0.8], STEEL);
    place.cylinder([0, 0.04, 0], [0.44, 0.08], DARK);
    place.cylinder([0, 0.87, 0], [0.43, 0.05], DARK);
  },
  /** Slim tube, its upper part shines */
  lamp(place) {
    place.cylinder([0, 2.9, 0], [0.24, 5.8], TUBE);
    place.cylinder([0, 7, 0], [0.22, 2.2], LIGHT);
    place.cylinder([0, 8.15, 0], [0.25, 0.1], TUBE);
    place.cylinder([0, 5.82, 0], [0.26, 0.06], DARK);
    place.cylinder([0, 0.05, 0], [0.38, 0.1], DARK);
  },
  /** Dark board on two red feet */
  stele(place) {
    for (const aside of [-0.32, 0.32]) place.box([aside, 1.2, 0], [0.08, 2.4, 0.08], RUST);
    place.box([0, 1.4, 0], [0.64, 1.9, 0.1], DARK);
    for (const side of [-1, 1] as const)
      place.face(
        place.look.materials.platformSigns,
        { at: [0, 1.95, side * 0.055], width: 0.62, height: 0.4, side },
        signPart.stele,
      );
  },
};

/** Lamps are seen from far away, the rest only close by */
export function drawSquareThings(site: StationSite, look: StationLook): void {
  for (const thing of look.place.squareThings) {
    const [x, z] = site.grid.spot(...thing.at);
    if (!site.isMine(x, z)) continue;
    site.addObstacle(x, z, OBSTACLE_M[thing.kind]);
    const draw = (): void => {
      DRAW[thing.kind](new ThingPlace(site, look, thing));
    };
    if (thing.kind === 'lamp') draw();
    else site.later(draw);
  }
}

/** Frame of steel around the soil of every tree that stands on the square */
export function drawTreePits(site: StationSite, { place }: StationLook): void {
  const { trees, cx, cz } = site.tile;
  const { turn } = site.grid;
  const outline = place.plaza.flat();
  for (const [treeX, treeZ] of trees) {
    const [x, z] = [cx + treeX / 100, cz + treeZ / 100];
    if (!isInOutline(outline, x, z)) continue;
    const [along, across] = site.grid.trackSpot(x, z);
    site.later(() => {
      site.part('stBox', [x, site.groundAt(x, z), z], [PIT_M, 0.08, PIT_M], turn, SOIL);
      for (const side of [-PIT_M / 2, PIT_M / 2]) {
        site.box([along + side, across, 0.02], [0.08, 0.1, PIT_M + 0.08], STEEL);
        site.box([along, across + side, 0.02], [PIT_M + 0.08, 0.1, 0.08], STEEL);
      }
    });
  }
}
