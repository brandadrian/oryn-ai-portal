import type { LoadingContent } from '../../content/schemas/loading';
import type { MenusContent } from '../../content/schemas/menus';
import { Progress } from '../../domain/loading/progress';
import { areBuilt, buildTiles, NEAR_M, type TileWorld } from '../../domain/loading/surroundings';
import type { Point } from '../../shared/geometry';
import type { LoadingScreen } from '../../ui/loading/loading-screen';

/** A jump shows the screen only if it takes longer than this */
const JUMP_PATIENCE_MS = 500;
/** After this time the player may go in, although something is still missing */
const ANYWAY_AFTER_MS = 10_000;
const LOOK_EVERY_MS = 100;

export interface GateContent {
  labels: MenusContent['loading'];
  loading: LoadingContent;
}

export interface GateParts {
  screen: Pick<LoadingScreen, 'show' | 'progress' | 'offer' | 'hide' | 'isOpen'>;
  world: TileWorld;
  content: GateContent;
  random: () => number;
}

export interface Start {
  /** Where the player stands */
  place: Point;
  /** Name of the start place, if the player has chosen one */
  name?: string | undefined;
  /** Leads back to the choice of the start place */
  back: () => void;
}

export interface Jump {
  target: Point;
  /** Distance around the target that the jump loads */
  reach: number;
}

/** Keeps the player out of the city until the surroundings are built. */
export class LoadingGate {
  readonly #parts: GateParts;
  /** Only the newest wait counts */
  #turn = 0;
  #timers: ReturnType<typeof setTimeout>[] = [];

  constructor(parts: GateParts) {
    this.#parts = parts;
  }

  /** Is the player held back? */
  get isCovering(): boolean {
    return this.#parts.screen.isOpen;
  }

  /** Opens at once if everything around the start place is built. */
  async coverStart(start: Start): Promise<void> {
    const { world, screen } = this.#parts;
    const turn = this.#newTurn();
    const keys = world.keysAround(start.place, NEAR_M);
    if (areBuilt(world, keys)) {
      screen.hide();
      return;
    }
    this.#show(start.name);
    this.#offerAnywayLater(start);
    const progress = new Progress();
    const isComplete = await buildTiles(world, keys, (built) => {
      if (turn === this.#turn) screen.progress(progress.update(built, keys.length));
    });
    if (turn !== this.#turn) return;
    if (isComplete) this.open();
    else this.#fail(() => void this.coverStart(start), start.back);
  }

  /** A jump has started. The screen only appears if it takes a while. */
  jumpBegins({ target, reach }: Jump): void {
    const { world, screen } = this.#parts;
    const turn = this.#newTurn();
    // Already open, at the first load or after a failure: it stays as it is, the bar must not go back
    if (screen.isOpen) {
      screen.offer([]);
      return;
    }
    const keys = world.keysAround(target, reach);
    const progress = new Progress();
    const look = () => {
      if (turn !== this.#turn) return;
      screen.progress(progress.update(keys.filter((key) => world.isBuilt(key)).length, keys.length));
      this.#later(look, LOOK_EVERY_MS);
    };
    this.#later(() => {
      this.#show();
      look();
    }, JUMP_PATIENCE_MS);
  }

  jumpFailed(retry: () => void): void {
    this.#newTurn();
    this.#show();
    this.#fail(retry, () => {
      this.open();
    });
  }

  /** Lets the player in. */
  open(): void {
    this.#newTurn();
    this.#parts.screen.hide();
  }

  #newTurn(): number {
    this.#timers.forEach(clearTimeout);
    this.#timers = [];
    return ++this.#turn;
  }

  #later(run: () => void, ms: number): void {
    this.#timers.push(setTimeout(run, ms));
  }

  #show(name?: string): void {
    const { screen, content, random } = this.#parts;
    const { sayings, pictures } = content.loading;
    const saying = sayings[Math.floor(random() * sayings.length)] ?? '';
    const picture = name === undefined ? undefined : pictures[name];
    screen.show(saying, name !== undefined && picture ? { name, picture } : undefined);
  }

  /** As soon as the ground below the player is there, going in is offered. */
  #offerAnywayLater({ place }: Start): void {
    const { world, screen, content } = this.#parts;
    const offer = () => {
      if (!areBuilt(world, world.keysAround(place, 0))) {
        this.#later(offer, LOOK_EVERY_MS);
        return;
      }
      screen.offer([
        {
          label: content.labels.anyway,
          press: () => {
            this.open();
          },
        },
      ]);
    };
    this.#later(offer, ANYWAY_AFTER_MS);
  }

  #fail(retry: () => void, back: () => void): void {
    const { screen, content } = this.#parts;
    const { failed, retry: again, back: previous } = content.labels;
    this.#newTurn();
    screen.offer(
      [
        { label: again, press: retry },
        {
          label: previous,
          press: () => {
            this.open();
            back();
          },
        },
      ],
      failed,
    );
  }
}
