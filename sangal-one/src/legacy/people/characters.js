// SANGAL ONE · The player as Saba or Ueli: figures, punching, grumbling and greeting
// Thin adapter: the figures are in src/world/people/player, the rules in src/domain/people and src/app/people
import { PlayerTemper } from '../../app/people/player-temper';
import { PlayerWardrobe, rememberedCharacter } from '../../app/people/player-wardrobe';
import { PlayerSounds } from '../../audio/player-sounds';
import { isBoxer } from '../../domain/people/player-character';
import { DizzyStars } from '../../world/people/player/dizzy-stars';
import { createPlayerFigureKit } from '../../world/people/player/player-figure';
import { mixer } from '../audio/sound.js';
import { sayLine } from '../audio/voices.js';
import { content } from '../core/loaded-data.js';
import { cityTime } from '../core/loop.js';
import { LEVEL } from '../core/quality/levels.js';
import { S } from '../core/renderer.js';
import { game } from '../core/state.js';
import { gapAt } from '../traffic/traffic.js';
import { hop } from '../ui/camera.js';
import { archive } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { settings } from '../ui/settings.js';
import { starting } from '../ui/start.js';
import { blob, hero, people } from './people.js';
import { hit } from './player.js';
import { evade, speak } from './reactions.js';

const VOICE_RANGE = 30;

export let character, heroHead, punching, figureKit;
/** Names and descriptions for the start screen, filled in setup() from the content of the year. */
export const CHARACTERS = {};
let wardrobe, temper;

export function chooseCharacter(name) {
  ({ id: character, head: heroHead } = wardrobe.choose(name));
  document.documentElement.classList.toggle('boxer', isBoxer(character));
}
export function punch() {
  temper.punch();
  punching = temper.punchLeft;
}
export const mutterNow = () => temper.mutterNow();
export const stagger = (person) => temper.stagger(person);

// The other scripts set their names later in their own setup(), so everything is looked up when needed
const createWorld = () => ({
  lines: content.talk.hero,
  sounds: new PlayerSounds(() => mixer.playing),
  stars: new DizzyStars((stars) => S.add(stars)),
  hero,
  people,
  figure: () => ({ id: character, head: heroHead }),
  player: () => ({
    x: game.x,
    z: game.z,
    a: game.a,
    pitch: game.pitch,
    isDriving: Boolean(game.drive),
    isInAir: Boolean(hop),
  }),
  cityTime: () => cityTime,
  isWindowOpen: () => !document.getElementById('big').hidden || archive.open || info.open,
  isInMenu: () => starting || settings.open,
  clearanceAt: (x, z) => gapAt(x, z),
  isBlocked: (x, z) => hit(x, z),
  prepare: (person) => evade(person, person.group.position.x, person.group.position.z, 0, 0, 0),
  showBubble: (owner, text) => speak(owner, text),
  sayLine(text, at, follow) {
    sayLine(text, at.x, at.z, VOICE_RANGE, follow && (() => [follow().x, follow().z]));
  },
  random: () => Math.random(),
  now: () => performance.now(),
});

export function setup() {
  Object.assign(CHARACTERS, content.start.characters);
  figureKit = createPlayerFigureKit(LEVEL != 'niedrig');
  wardrobe = new PlayerWardrobe(hero, figureKit, blob);
  chooseCharacter(rememberedCharacter());
  temper = new PlayerTemper(createWorld());
  punching = 0;
  game.heroStep = (dt) => {
    temper.update(dt);
    punching = temper.punchLeft;
  };
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code == 'KeyB') punch();
    if (e.code == 'KeyP') mutterNow();
  });
}
