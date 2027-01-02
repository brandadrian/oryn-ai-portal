/** Somebody a speech bubble can follow: a figure with a place in the world. */
export interface BubbleOwner {
  group: { visible: boolean; position: { x: number; y: number; z: number } };
}

export interface Bubble {
  d: HTMLElement;
  p: BubbleOwner | null;
  end: number;
  /** Set by scenes that keep a bubble for themselves. */
  own?: unknown;
}

export interface BubbleSurroundings {
  now: () => number;
  /** True while a full-screen view (the map) covers the game. */
  isCovered: () => boolean;
  /** Screen position of a point in the world, each axis from -1 to 1, z above 1 is behind the camera. */
  project: (x: number, y: number, z: number) => { x: number; y: number; z: number };
  screen: () => { width: number; height: number };
}

const SHOW_SECONDS = 2.6;
const HEAD_HEIGHT = 2.15;
const EDGE = 0.95;

/** Shows a line above a figure of a scene. If all bubbles are busy, a passer-by loses theirs. */
export function showBubble(
  bubbles: readonly Bubble[],
  owner: BubbleOwner,
  text: string,
  milliseconds: number,
): void {
  const bubble =
    bubbles.find(({ p: speaker }) => speaker === owner) ??
    bubbles.find(({ p: speaker }) => !speaker) ??
    bubbles.find(({ own }) => !own);
  if (!bubble) return;
  bubble.p = owner;
  bubble.end = performance.now() + milliseconds;
  bubble.d.textContent = text;
}

/** The few speech bubbles of the game: a bubble is free while it has no owner. */
export class SpeechBubbles {
  readonly bubbles: Bubble[];
  #around: BubbleSurroundings;

  constructor(count: number, around: BubbleSurroundings, parent: HTMLElement) {
    this.#around = around;
    this.bubbles = Array.from({ length: count }, () => {
      const element = document.createElement('div');
      element.className = 'bubble';
      element.hidden = true;
      parent.append(element);
      return { d: element, p: null, end: 0 };
    });
  }

  /** Shows a line above somebody, unless all bubbles are busy or the same line is already shown. */
  speak(owner: BubbleOwner, text: string): void {
    const free = this.bubbles.find((bubble) => !bubble.p);
    if (!free || this.bubbles.some((other) => other.p === owner || (other.d.textContent === text && other.p)))
      return;
    free.p = owner;
    free.end = this.#around.now() + SHOW_SECONDS * 1000;
    free.d.textContent = text;
  }

  /** Moves the bubbles to the heads of their owners; bubbles that ran out are hidden. */
  place(): void {
    const { now, isCovered, project, screen } = this.#around;
    for (const bubble of this.bubbles) {
      if (!bubble.p) continue;
      const group = bubble.p.group;
      if (now() > bubble.end || !group.visible || isCovered()) {
        bubble.p = null;
        bubble.d.hidden = true;
        continue;
      }
      const spot = project(group.position.x, group.position.y + HEAD_HEIGHT, group.position.z);
      const isOn = spot.z < 1 && Math.abs(spot.x) < EDGE && Math.abs(spot.y) < 1;
      bubble.d.hidden = !isOn;
      if (!isOn) continue;
      const { width, height } = screen();
      const left = (((spot.x + 1) * width) / 2) | 0;
      const top = (((1 - spot.y) * height) / 2) | 0;
      bubble.d.style.transform = `translate(-50%,-100%) translate(${left}px,${top}px)`;
    }
  }
}
