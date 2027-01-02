// Connects the start screen (src/ui/start) with the game
import type { Hotspot } from '../../../content/schemas/hotspots';
import { viewTowards } from '../../../domain/controls/looking';
import { toCharacterId } from '../../../domain/people/player-character';
import { startCameraFor } from '../../../ui/start/start-camera';
import { StartScreen, type StartScreenHost } from '../../../ui/start/start-screen';
import type { PasserFigure } from '../../../world/people/passer';
import { keepSession } from '../../browser-session';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Is the start screen open? */
export let starting: boolean;
let screen: StartScreen;
let chosenPlace: string | undefined;
/** How far the picture is turned away from the view of the place, in radians */
let turn = 0;

export function showStart(): void {
  screen.show();
}

export function beginGame(): void {
  screen.begin();
}

const host: StartScreenHost = {
  character() {
    const characters: { character: string } = parts.characters;
    return characters.character;
  },
  chooseCharacter(id) {
    parts.characters.chooseCharacter(toCharacterId(id));
  },
  travelTo({ name, x, z }, onArrival) {
    chosenPlace = name;
    turn = turnAt(name);
    parts.travel.jumpToPlace(x, z, onArrival);
  },
  lookAt({ lookX, lookZ }) {
    game.a = viewTowards(game, { x: lookX, z: lookZ });
    game.pitch = 0.065;
    game.lastUI = -999;
  },
  interruptGame() {
    if (game.drive) parts.vehicles.toggleRide(true);
    parts.menuHost.menuHost.coverGame();
    game.exploring = true;
  },
  onToggle(isOpen) {
    starting = isOpen;
    game.keys = {};
    if (isOpen) return;
    game.lastUI = -999;
    parts.loading.coverStart(chosenPlace);
    parts.pipoGreeting.startGreeting();
  },
};

/** Looks at the player from the front while the start screen is open. */
export function startCamera(now: number): void {
  const view = startCameraFor(
    { x: game.x, z: game.z, angle: game.a + turn },
    { width: window.innerWidth, height: window.innerHeight },
    now,
  );
  parts.camera.aimCamera({ ...view, y: parts.decks.feet() + view.height }, view.distance);
  const people: { hero: PasserFigure } = parts.people;
  people.hero.group.visible = true;
}

function findHotspot(name: string): Hotspot {
  const found = parts.hotspots.hotspotList.find((place) => place.name === name);
  if (!found) throw new Error(`The start place ${name} is not in the list of hotspots`);
  return found;
}

/** The player looks into the camera, seen from the direction in which they walk. */
export const facing = (): number => Math.PI - turn;

function turnAt(name: string): number {
  const degrees = content.start.places.find((place) => place.name === name)?.turn ?? 0;
  return (degrees * Math.PI) / 180;
}

export function setup(): void {
  starting = false;
  turn = 0;
  const { menus, start, credits } = content;
  screen = new StartScreen(
    {
      labels: menus.start,
      lead: start.lead,
      places: start.places.map(({ name, text }) => ({ ...findHotspot(name), text })),
      characters: Object.entries(start.characters).map(([id, { name, text }]) => ({ id, name, text })),
      credits: credits.short,
    },
    host,
  );
  // With a place in the address or a saved one the game goes on at once
  if (!parts.levels.savedSpot && !/^#-?\d/.test(location.hash)) showStart();
  else parts.pipoGreeting.greetAtFirstInput();
  keepSession(
    () =>
      starting || game.passenger || parts.funicular.riding
        ? null
        : { x: game.x, z: game.z, ...parts.citymap.travelTarget, angle: game.a },
    parts.renderer.R.domElement,
  );
}
