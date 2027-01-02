// SANGAL ONE · The player as Saba or Ueli: figures, punching, grumbling and greeting
// Figures: src/world/people/player, rules: src/domain/people and src/app/people
import { parts } from '../parts';
import { PlayerTemper, type Passerby, type TemperWorld } from '../../people/player-temper';
import { PlayerWardrobe, rememberedCharacter, type LoadModel } from '../../people/player-wardrobe';
import { PlayerSounds } from '../../../audio/player-sounds';
import type { StartContent } from '../../../content/schemas/start';
import { idleStance } from '../../../domain/people/idle-stance';
import { isBoxer, type CharacterId } from '../../../domain/people/player-character';
import { DizzyStars } from '../../../world/people/player/dizzy-stars';
import {
  createHeadFeatures,
  createPlayerFigureKit,
  type PlayerFigureKit,
} from '../../../world/people/player/player-figure';
import { createModelFigure } from '../../../world/people/player/model-figure';
import { gameModels } from '../core/game-models';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isReading, isSettingsOpen, isStartOpen } from '../open-windows';

const VOICE_RANGE = 30;

/** Names and descriptions for the start screen. */
export let CHARACTERS: StartContent['characters'];
export let character: CharacterId;
let heroHead: TemperWorld['hero']['group'];
let wardrobe: PlayerWardrobe;
let temper: PlayerTemper;

export function chooseCharacter(name: string | null): void {
  ({ id: character, head: heroHead } = wardrobe.choose(name));
  document.documentElement.classList.toggle('boxer', isBoxer(character));
}

export function stagger(person: Passerby): void {
  temper.stagger(person);
}

const createWorld = (): TemperWorld => ({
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
    isDriving: game.drive,
    isInAir: Boolean(parts.camera.hop),
  }),
  cityTime: () => parts.loop.cityTime,
  isWindowOpen: isReading,
  isInMenu: () => isStartOpen() || isSettingsOpen(),
  clearanceAt: (x, z) => parts.traffic.gapAt(x, z),
  isBlocked: (x, z) => parts.player.hit(x, z),
  prepare: (person) => {
    parts.reactions.evade(person, person.group.position, { x: 0, z: 0 }, 0);
  },
  showBubble: (owner, text) => {
    parts.reactions.speak(owner, text);
  },
  sayLine(text, at, follow) {
    const place = follow && ((): [number, number] => [follow().x, follow().z]);
    parts.voices.sayLine(text, at.x, at.z, VOICE_RANGE, place);
  },
  random: () => Math.random(),
  now: () => performance.now(),
});

/** The models wait for the first picture of the game, so that the start does not take longer. */
let showFirstFrame: () => void;
const firstFrame = new Promise<void>((resolve) => (showFirstFrame = resolve));

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

const loadModel =
  (kit: PlayerFigureKit): LoadModel =>
  async (id, figure) => {
    const entry = content.models.players?.[id];
    await firstFrame;
    const model = entry && (await gameModels().create(entry.look));
    if (!model) return null;
    return createModelFigure(model, figure, createHeadFeatures(kit, id), entry.eyes, {
      stanceAt: (seconds) => idleStance(id, seconds),
      seconds: () => performance.now() / 1000,
      isAllowed: () => !lessMotion.matches,
    });
  };

export function setup(): void {
  CHARACTERS = content.start.characters;
  const figureKit = createPlayerFigureKit(parts.levels.LEVEL !== 'niedrig');
  wardrobe = new PlayerWardrobe(parts.people.hero, figureKit, parts.people.blob, loadModel(figureKit));
  chooseCharacter(rememberedCharacter());
  temper = new PlayerTemper(createWorld());
  game.heroStep = (seconds) => {
    showFirstFrame();
    temper.update(seconds);
  };
  addEventListener('keydown', ({ code, repeat }) => {
    if (repeat) return;
    if (code === 'KeyB') temper.punch();
    if (code === 'KeyP') temper.mutterNow();
  });
}
