// Connects the large map (src/ui/map) and the jump to other parts of the city with the game
import type { DistrictMap } from '../../../domain/city/district-map';
import { isLoaded } from '../../../domain/city/tile';
import { readAddress } from '../../../domain/map/address-spot';
import { isInArea, type Area } from '../../../domain/map/area';
import { MapView } from '../../../domain/map/map-view';
import { nearestOutside as findOutside, streetPieces } from '../../../domain/map/nearest-outside';
import type { RoundObstacle } from '../../../domain/people/player-rules';
import type { Point } from '../../../shared/geometry';
import { CityMap } from '../../../ui/map/city-map';
import { attachMapControls } from '../../../ui/map/map-controls';
import { MapPictures } from '../../../ui/map/map-pictures';
import { pageElement } from '../../../ui/page-elements';
import { session } from '../../browser-session';
import { FarTravel } from '../../travel/far-travel';
import { content, dataFolder } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Target of a jump that is under way, otherwise null */
export let travelTarget: Point | null = null;
export const mapView = new MapView();
let pictures: MapPictures;
let map: CityMap;
let journeys: FarTravel;

/** Streets around a jump are searched up to here */
const SEARCH_M = 70;
const TREE_DISTANCE_M = 0.35;

const redraw = (): void => {
  game.lastUI = -999;
};

const cityDistricts = (): DistrictMap => {
  const source: { districts: DistrictMap } = parts.districts;
  return source.districts;
};

export function cityArea(): Area {
  const [west, east, north, south] = cityDistricts().area;
  return { west, east, north, south };
}

/** Draws the city from above, one unit of the canvas is one metre. */
export function mapPieces(
  context: CanvasRenderingContext2D,
  ...[west, east, north, south, scale]: [
    west: number,
    east: number,
    north: number,
    south: number,
    scale: number,
  ]
): void {
  pictures.draw(context, { west, east, north, south }, scale);
}

export function drawCityMap(canvas: HTMLCanvasElement): void {
  const car = game.drive ? null : { x: game.cx, z: game.cz };
  map.draw(canvas, {
    player: { x: game.x, z: game.z, angle: game.a },
    car,
    goal: parts.missions.missions.target,
  });
}

function isFree(x: number, z: number): boolean {
  const trees: { collisions: readonly RoundObstacle[] } = parts.trees;
  return (
    parts.travel.hasRoomFor(x, z) &&
    !trees.collisions.some(
      ([treeX, treeZ, radius]) => Math.hypot(treeX - x, treeZ - z) < radius + TREE_DISTANCE_M,
    )
  );
}

function nearestOutside({ x, z }: Point): Point | null {
  const decks: { onGround: <Answer>(ask: () => Answer) => Answer } = parts.decks;
  const districts = cityDistricts();
  const streets = districts.keysAround(x, z, SEARCH_M).flatMap((key) => {
    const tile = districts.tiles.get(key);
    return isLoaded(tile) ? [...streetPieces(tile)] : [];
  });
  return decks.onGround(() => findOutside({ x, z }, streets, isFree));
}

export function travelFar(x: number, z: number, then?: () => void, isExact?: boolean): void {
  void journeys.go({ x, z }, then, isExact);
}

function createJourneys(): FarTravel {
  const { loading, failed } = content.menus.map;
  return new FarTravel({
    area: cityArea(),
    loadAround: async (x, z, radius) => {
      await parts.districts.loadAround(x, z, radius);
    },
    nearestOutside,
    setTarget: (target) => {
      travelTarget = target;
    },
    onDeparture(target, reach) {
      // Behind the start screen the journey is only a preview
      if (!parts.start.starting) parts.loading.gate.jumpBegins({ target, reach });
      if (!parts.start.starting && travelTarget) session.remember({ ...travelTarget, angle: game.a });
      parts.menuHost.largeMap().hidden = true;
      parts.vehicles.say(loading);
    },
    onArrival({ x, z }) {
      parts.loading.gate.open();
      Object.assign(game, { x, z, districtNext: 0 });
      cityDistricts().near = '';
      parts.districts.districtStep(performance.now());
      parts.travel.land();
    },
    onFailure: (retry) => {
      parts.vehicles.say(failed);
      parts.loading.gate.jumpFailed(retry);
    },
  });
}

/** The small map opens the large one. */
function openMap(): void {
  if (!parts.guide.archive.open) {
    parts.menuHost.largeMap().hidden = false;
    game.keys = {};
    redraw();
  }
  mapView.centreOn(game);
}

export function setup(): void {
  const { touchHelp, mouseHelp } = content.menus.map;
  const { levels, menuHost, travel } = parts;
  const isPhone = !menuHost.hasKeyboard();
  pictures = new MapPictures(`${dataFolder}tiles/`, cityArea(), redraw);
  map = new CityMap({
    view: mapView,
    pictures,
    hotspots: parts.hotspots.hotspotList,
    parts: cityDistricts().places,
    help: isPhone ? touchHelp : mouseHelp,
    enlargement: isPhone ? 1.35 : 1,
  });
  journeys = createJourneys();

  if (levels.savedSpot && !isInArea(cityArea(), levels.savedSpot)) levels.discardSavedSpot();
  const address = readAddress(location.hash);
  const spot = address ?? levels.savedSpot;
  if (spot) {
    const look = () => {
      if (spot.angle !== undefined) game.a = spot.angle;
    };
    // Already now, so that another reload during the journey keeps the direction
    look();
    travelFar(
      spot.x,
      spot.z,
      () => {
        look();
        parts.loading.coverStart();
      },
      !address,
    );
  }
  void parts.districts.loadAround(game.x, game.z, levels.DETAIL.view.load);

  pageElement('map').addEventListener('click', openMap);
  attachMapControls(menuHost.largeMap(), mapView, {
    redraw,
    jumpTo: ({ x, z }) => {
      travel.jumpTo(x, z);
    },
  });
}
