import { Group, type BufferGeometry, type Material } from 'three';
import { StreetSounds } from '../../audio/street-sounds';
import { AskingMan } from '../../domain/people/asking-man';
import { ChoiceQuestion } from '../../ui/choice/choice-question';
import { createAskingMan } from '../../world/people/asking-man';
import { AskingManMotion, createCoin } from '../../world/people/asking-man-motion';
import type { PosedFigure } from '../../world/people/figure-builder';
import { createPipo } from '../../world/people/pipo';
import { createPipoFace } from '../../world/people/pipo-face';
import { PipoStand } from './pipo-stand';
import { showBubble } from './speech-bubbles';
import { speakLine, type StreetWorld } from './street-world';

const FOOTSTEP_RANGE = 16;
/** After a pause of the browser nobody makes a giant step. */
const LONGEST_STEP = 0.1;

/** The figures with a name in the street: Pipo at his places and the man who asks for a franc. */
export class StreetPeople {
  readonly pipos: PipoStand[];
  readonly man: AskingMan;
  readonly #world: StreetWorld;
  readonly #pipoFace: [BufferGeometry, Material];
  readonly #motion: AskingManMotion;
  readonly #question: ChoiceQuestion<'yes' | 'no'>;
  readonly #sounds: StreetSounds;
  #lastTime: number | null = null;

  constructor(world: StreetWorld) {
    this.#world = world;
    this.#sounds = new StreetSounds(world.mixer, world.random);
    this.#pipoFace = createPipoFace(world.face[0]);
    const { label, yes, no } = world.content.askingMan.question;
    this.#question = new ChoiceQuestion({
      label,
      options: [
        { id: 'yes', ...yes },
        { id: 'no', ...no },
      ],
      onPick: (id) => {
        this.man.answer(id === 'yes');
      },
    });
    const figure = createAskingMan(world.kit, world.face);
    const coin = createCoin();
    world.addToScene(coin);
    this.#motion = new AskingManMotion(figure, coin);
    this.man = this.#createMan();
    this.pipos = world.content.pipo.places.map(
      (place) => new PipoStand(world, this.#sounds, createPipo(world.kit, this.#pipoFace), place),
    );
  }

  get isAsking(): boolean {
    return this.#question.open;
  }

  /** Another Pipo without a place, for somebody who calls him. */
  createPipo(): PosedFigure {
    return createPipo(this.#world.kit, this.#pipoFace).figure;
  }

  /** Sends the man at once, wherever he is now. */
  callMan(): boolean {
    if (this.man.state !== 'away') this.man.vanish();
    return this.man.appear();
  }

  /** Runs beside the main loop. An error in one picture must not stop the game. */
  run(time: () => number | undefined): void {
    const next = () => {
      requestAnimationFrame(next);
      const now = time();
      if (now === undefined) return;
      try {
        this.update(now);
      } catch (error) {
        console.error(error);
      }
    };
    requestAnimationFrame(next);
  }

  /** `time` is the clock of the city in milliseconds. It stands still while a menu is open. */
  update(time: number): void {
    const passed = this.#lastTime === null ? 0 : (time - this.#lastTime) / 1000;
    const seconds = Math.max(0, Math.min(LONGEST_STEP, passed));
    this.#lastTime = time;
    for (const pipo of this.pipos) pipo.step(seconds);
    this.#stepMan(seconds);
  }

  #stepMan(seconds: number): void {
    const { man } = this;
    const world = this.#world;
    const pose = man.step(seconds);
    if (!pose) return;
    const stage = {
      ground: world.groundAt(man.x, man.z),
      playerFeet: world.player().y,
      cameraDistance: world.cameraDistance(man.x, man.z),
    };
    this.#motion.update(man, pose, stage, seconds);
  }

  #createMan(): AskingMan {
    const world = this.#world;
    const { area, lines } = world.content.askingMan;
    const standIn = { group: new Group(), limbs: [] };
    return new AskingMan(
      {
        ...world,
        area,
        say: (id, milliseconds) => {
          const { man } = this;
          showBubble(world.bubbles(), standIn, lines[id].text, milliseconds);
          speakLine(world, 'mann', lines[id], man, () => [man.x, man.z]);
        },
        setQuestionOpen: (isOpen) => {
          this.#question.open = isOpen;
        },
        takeCoin: () => {
          this.#sounds.coin();
        },
        footstep: () => {
          this.#sounds.footstep(world.loudnessAt(this.man, FOOTSTEP_RANGE));
        },
        hide: () => {
          this.#motion.hide();
        },
      },
      standIn,
    );
  }
}
