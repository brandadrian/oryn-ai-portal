// SANGAL ONE · Connects the large map (src/ui/map) and the jump to other parts of the city with the former scripts
import { parts } from '../parts';
import { session } from '../../browser-session';
import { FarTravel } from '../../travel/far-travel';
import { readAddress } from '../../../domain/map/address-spot';
import { MapView } from '../../../domain/map/map-view';
import { nearestOutside as findOutside, streetPieces } from '../../../domain/map/nearest-outside';
import { CityMap } from '../../../ui/map/city-map';
import { attachMapControls } from '../../../ui/map/map-controls';
import { MapPictures } from '../../../ui/map/map-pictures';
import { content, dataFolder } from '../core/loaded-data';
import { game } from '../core/state';

/** Target of a jump that is under way, otherwise null */
export let travelTarget = null;
export const mapView = new MapView();
let pictures, map, journeys;

const redraw = () => (game.lastUI = -999);

export function cityArea() {
  const [west, east, north, south] = parts.districts.districts.area;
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
  ![-0.3, 0.3].some((r) => parts.player.hit(x + r, z - 0.3) || parts.player.hit(x + r, z + 0.3)) &&
  !parts.trees.collisions.some(([u, w, radius]) => Math.hypot(u - x, w - z) < radius + 0.35);

export function nearestOutside(x, z) {
  const tiles = parts.districts.tilesAround(x, z, 70).map((key) => parts.districts.districts.tiles.get(key));
  const streets = tiles.filter((tile) => tile?.ground).flatMap((tile) => [...streetPieces(tile)]);
  const place = parts.decks.onGround(() => findOutside({ x, z }, streets, isFree));
  return place && [place.x, place.z];
}

export const travelFar = (x, z, then) => journeys.go({ x, z }, then);

function createJourneys() {
  const { loading, failed } = content.menus.map;
  return new FarTravel({
    area: cityArea(),
    loadAround: parts.districts.loadAround,
    nearestOutside({ x, z }) {
      const place = nearestOutside(x, z);
      return place && { x: place[0], z: place[1] };
    },
    setTarget: (target) => (travelTarget = target),
    onDeparture() {
      if (!parts.start.starting) session.remember({ ...travelTarget, angle: game.a });
      parts.menuHost.largeMap().hidden = true;
      parts.vehicles.say(loading);
    },
    onArrival({ x, z }) {
      Object.assign(game, { x, z, districtNext: 0 });
      parts.districts.districts.near = '';
      parts.districts.districtStep(performance.now());
      parts.travel.land();
    },
    onFailure: () => parts.vehicles.say(failed),
  });
}

export function setup() {
  const { touchHelp, mouseHelp } = content.menus.map;
  pictures = new MapPictures(`${dataFolder}tiles/`, cityArea(), redraw);
  map = new CityMap({
    view: mapView,
    pictures,
    hotspots: parts.hotspots.hotspotList,
    parts: parts.districts.districts.places,
    help: parts.districts.SMALL_SCREEN ? touchHelp : mouseHelp,
    enlargement: parts.districts.SMALL_SCREEN ? 1.35 : 1,
  });
  journeys = createJourneys();

  const [, x, z, angle] = parts.levels.savedSpot ?? [];
  const spot = parts.levels.savedSpot ? { x, z, angle } : readAddress(location.hash);
  if (spot) travelFar(spot.x, spot.z, () => (game.a = spot.angle || game.a));
  parts.districts.loadAround(game.x, game.z, parts.districts.VIEW.load);

  document.getElementById('map').addEventListener('click', () => mapView.centreOn(game));
  attachMapControls(parts.menuHost.largeMap(), mapView, {
    redraw,
    jumpTo: (place) => parts.travel.jumpTo(place.x, place.z),
  });
}
