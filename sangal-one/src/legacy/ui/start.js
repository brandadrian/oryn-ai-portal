// SANGAL ONE · Connects the start screen (src/ui/start) with the former scripts
import { parts } from '../parts.js';
import { keepSession } from '../../app/browser-session';
import { viewTowards } from '../../domain/controls/looking';
import { startCameraFor } from '../../ui/start/start-camera';
import { StartScreen } from '../../ui/start/start-screen';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

export let starting, showStart, beginGame;

const host = {
  character: () => parts.characters.character,
  chooseCharacter: (id) => parts.characters.chooseCharacter(id),
  travelTo: ({ x, z }, onArrival) => parts.travel.jumpTo(x, z, onArrival),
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
    if (!isOpen) game.lastUI = -999;
  },
};

export function startCamera(now) {
  const screen = { width: innerWidth, height: innerHeight };
  const camera = startCameraFor({ x: game.x, z: game.z, angle: game.a }, screen, now);
  parts.renderer.C.position.set(camera.x, parts.decks.feet() + camera.height, camera.z);
  parts.renderer.C.rotation.set(camera.pitch, camera.yaw, 0, 'YXZ');
  parts.renderer.sky.position.copy(parts.renderer.C.position);
  parts.trees.leafClear.value = camera.distance;
  parts.people.hero.group.visible = true;
}

export function setup() {
  starting = false;
  const { menus, start, credits } = content;
  const screen = new StartScreen(
    {
      labels: menus.start,
      lead: start.lead,
      places: start.places.map((name) => parts.hotspots.hotspotList.find((place) => place.name === name)),
      characters: Object.entries(parts.characters.CHARACTERS).map(([id, { name, text }]) => ({
        id,
        name,
        text,
      })),
      credits: credits.short,
    },
    host,
  );
  showStart = () => screen.show();
  beginGame = () => screen.begin();
  // With a place in the address or after a change of the quality the game goes on at once
  if (!parts.levels.savedSpot && !/^#-?\d/.test(location.hash)) showStart();
  keepSession(
    () => (starting ? null : { x: game.x, z: game.z, ...parts.citymap.travelTarget, angle: game.a }),
    parts.renderer.R.domElement,
  );
}
