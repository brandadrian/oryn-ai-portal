// SANGAL ONE · The player as Saba or Ueli: figures, punching, grumbling and greeting
// Thin adapter: the figures are in src/world/people/player, the rules in src/domain/people and src/app/people
import { parts } from '../parts.js';
import { PlayerTemper } from '../../app/people/player-temper';
import { PlayerWardrobe, rememberedCharacter } from '../../app/people/player-wardrobe';
import { PlayerSounds } from '../../audio/player-sounds';
import { isBoxer } from '../../domain/people/player-character';
import { DizzyStars } from '../../world/people/player/dizzy-stars';
import { createPlayerFigureKit } from '../../world/people/player/player-figure';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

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
  sounds: new PlayerSounds(() => parts.sound.mixer.playing),
  stars: new DizzyStars((stars) => parts.renderer.S.add(stars)),
  hero: parts.people.hero,
  people: parts.people.people,
  figure: () => ({ id: character, head: heroHead }),
  player: () => ({
    x: game.x,
    z: game.z,
    a: game.a,
    pitch: game.pitch,
    isDriving: Boolean(game.drive),
    isInAir: Boolean(parts.camera.hop),
  }),
  cityTime: () => parts.loop.cityTime,
  isWindowOpen: () =>
    !document.getElementById('big').hidden || parts.guide.archive.open || parts.info.info.open,
  isInMenu: () => parts.start.starting || parts.settings.settings.open,
  clearanceAt: (x, z) => parts.traffic.gapAt(x, z),
  isBlocked: (x, z) => parts.player.hit(x, z),
  prepare: (person) =>
    parts.reactions.evade(person, person.group.position.x, person.group.position.z, 0, 0, 0),
  showBubble: (owner, text) => parts.reactions.speak(owner, text),
  sayLine(text, at, follow) {
    parts.voices.sayLine(text, at.x, at.z, VOICE_RANGE, follow && (() => [follow().x, follow().z]));
  },
  random: () => Math.random(),
  now: () => performance.now(),
});

export function setup() {
  Object.assign(CHARACTERS, content.start.characters);
  figureKit = createPlayerFigureKit(parts.levels.LEVEL != 'niedrig');
  wardrobe = new PlayerWardrobe(parts.people.hero, figureKit, parts.people.blob);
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
