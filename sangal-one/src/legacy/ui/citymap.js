// SANGAL ONE · Connects the large map (src/ui/map) and the jump to other parts of the city with the former scripts
import { session } from '../../app/browser-session';
import { FarTravel } from '../../app/travel/far-travel';
import { readAddress } from '../../domain/map/address-spot';
import { MapView } from '../../domain/map/map-view';
import { nearestOutside as findOutside, streetPieces } from '../../domain/map/nearest-outside';
import { CityMap } from '../../ui/map/city-map';
import { attachMapControls } from '../../ui/map/map-controls';
import { MapPictures } from '../../ui/map/map-pictures';
import { onGround } from '../city/decks.js';
import { SMALL_SCREEN, VIEW, districtStep, districts, loadAround, tilesAround } from '../city/districts.js';
import { collisions } from '../city/trees.js';
import { content, dataFolder } from '../core/loaded-data.js';
import { savedSpot } from '../core/quality/levels.js';
import { hypot } from '../core/renderer.js';
import { game } from '../core/state.js';
import { hit } from '../people/player.js';
import { say } from '../traffic/vehicles.js';
import { hotspotList } from './hotspots.js';
import { largeMap } from './menu-host.js';
import { starting } from './start.js';
import { jumpTo, land } from './travel.js';

/** Target of a jump that is under way, otherwise null */
export let travelTarget = null;
export const mapView = new MapView();
let pictures, map, journeys;

const redraw = () => (game.lastUI = -999);

export function cityArea() {
  const [west, east, north, south] = districts.area;
  return { west, east, north, south };
}

export function mapPieces(context, west, east, north, south, scale) {
  pictures.draw(context, { west, east, north, south }, scale);
}

export function drawCityMap(canvas) {
  const car = game.drive ? null : { x: game.cx, z: game.cz };
  map.draw(canvas, { player: { x: game.x, z: game.z, angle: game.a }, car });
}

const isFree = (x, z) =>
  ![-0.3, 0.3].some((r) => hit(x + r, z - 0.3) || hit(x + r, z + 0.3)) &&
  !collisions.some(([u, w, radius]) => hypot(u - x, w - z) < radius + 0.35);

export function nearestOutside(x, z) {
  const tiles = tilesAround(x, z, 70).map((key) => districts.tiles.get(key));
  const streets = tiles.filter((tile) => tile?.ground).flatMap((tile) => [...streetPieces(tile)]);
  const place = onGround(() => findOutside({ x, z }, streets, isFree));
  return place && [place.x, place.z];
}

export const travelFar = (x, z, then) => journeys.go({ x, z }, then);

function createJourneys() {
  const { loading, failed } = content.menus.map;
  return new FarTravel({
    area: cityArea(),
    loadAround,
    nearestOutside({ x, z }) {
      const place = nearestOutside(x, z);
      return place && { x: place[0], z: place[1] };
    },
    setTarget: (target) => (travelTarget = target),
    onDeparture() {
      if (!starting) session.remember({ ...travelTarget, angle: game.a });
      largeMap().hidden = true;
      say(loading);
    },
    onArrival({ x, z }) {
      Object.assign(game, { x, z, districtNext: 0 });
      districts.near = '';
      districtStep(performance.now());
      land();
    },
    onFailure: () => say(failed),
  });
}

export function setup() {
  const { touchHelp, mouseHelp } = content.menus.map;
  pictures = new MapPictures(`${dataFolder}tiles/`, cityArea(), redraw);
  map = new CityMap({
    view: mapView,
    pictures,
    hotspots: hotspotList,
    parts: districts.places,
    help: SMALL_SCREEN ? touchHelp : mouseHelp,
    enlargement: SMALL_SCREEN ? 1.35 : 1,
  });
  journeys = createJourneys();

  const [, x, z, angle] = savedSpot ?? [];
  const spot = savedSpot ? { x, z, angle } : readAddress(location.hash);
  if (spot) travelFar(spot.x, spot.z, () => (game.a = spot.angle || game.a));
  loadAround(game.x, game.z, VIEW.load);

  document.getElementById('map').addEventListener('click', () => mapView.centreOn(game));
  attachMapControls(largeMap(), mapView, { redraw, jumpTo: (place) => jumpTo(place.x, place.z) });
}
