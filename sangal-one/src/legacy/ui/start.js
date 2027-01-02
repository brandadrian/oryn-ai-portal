// SANGAL ONE · Connects the start screen (src/ui/start) with the former scripts
import { keepSession } from '../../app/browser-session';
import { viewTowards } from '../../domain/controls/looking';
import { startCameraFor } from '../../ui/start/start-camera';
import { StartScreen } from '../../ui/start/start-screen';
import { feet } from '../city/decks.js';
import { leafClear } from '../city/trees.js';
import { content } from '../core/loaded-data.js';
import { savedSpot } from '../core/quality/levels.js';
import { C, R, sky } from '../core/renderer.js';
import { game } from '../core/state.js';
import { CHARACTERS, character, chooseCharacter } from '../people/characters.js';
import { hero } from '../people/people.js';
import { toggleRide } from '../traffic/vehicles.js';
import { travelTarget } from './citymap.js';
import { hotspotList } from './hotspots.js';
import { menuHost } from './menu-host.js';
import { jumpTo } from './travel.js';

export let starting, showStart, beginGame;

const host = {
  character: () => character,
  chooseCharacter: (id) => chooseCharacter(id),
  travelTo: ({ x, z }, onArrival) => jumpTo(x, z, onArrival),
  lookAt({ lookX, lookZ }) {
    game.a = viewTowards(game, { x: lookX, z: lookZ });
    game.pitch = 0.065;
    game.lastUI = -999;
  },
  interruptGame() {
    if (game.drive) toggleRide(true);
    menuHost.coverGame();
    game.exploring = true;
  },
  onToggle(isOpen) {
    starting = isOpen;
    game.keys = {};
    if (!isOpen) game.lastUI = -999;
  },
};

export function startCamera(now) {
  const screen = { width: innerWidth, height: innerHeight };
  const camera = startCameraFor({ x: game.x, z: game.z, angle: game.a }, screen, now);
  C.position.set(camera.x, feet() + camera.height, camera.z);
  C.rotation.set(camera.pitch, camera.yaw, 0, 'YXZ');
  sky.position.copy(C.position);
  leafClear.value = camera.distance;
  hero.group.visible = true;
}

export function setup() {
  starting = false;
  const { menus, start, credits } = content;
  const screen = new StartScreen(
    {
      labels: menus.start,
      lead: start.lead,
      places: start.places.map((name) => hotspotList.find((place) => place.name === name)),
      characters: Object.entries(CHARACTERS).map(([id, { name, text }]) => ({ id, name, text })),
      credits: credits.short,
    },
    host,
  );
  showStart = () => screen.show();
  beginGame = () => screen.begin();
  // With a place in the address or after a change of the quality the game goes on at once
  if (!savedSpot && !/^#-?\d/.test(location.hash)) showStart();
  keepSession(
    () => (starting ? null : { x: game.x, z: game.z, ...travelTarget, angle: game.a }),
    R.domElement,
  );
}
