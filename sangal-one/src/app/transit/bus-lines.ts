import {
  exitToFollow,
  fittingLines,
  nextLineStop,
  spotOnLine,
  type Exit,
} from '../../domain/transit/bus-route';
import type { BusesContent } from '../../content/schemas/buses';
import type { BusCar, LineState, RideLine } from './bus-types';

/** The nearest place of a line to a place, optionally only ahead in a heading and from a distance on */
export interface SpotOptions {
  heading?: number | null;
  from?: number;
  reach?: number;
}

/** The lines of the city and how a bus joins one */
export class BusLines {
  readonly lines: readonly RideLine[];
  readonly #kinds: BusesContent['kinds'];
  readonly #random: () => number;
  readonly #repaint: (bus: BusCar, line: { ref: string; dest: string } | null) => void;

  constructor(
    lines: readonly RideLine[],
    kinds: BusesContent['kinds'],
    random: () => number,
    repaint: (bus: BusCar, line: { ref: string; dest: string } | null) => void,
  ) {
    this.lines = lines;
    this.#kinds = kinds;
    this.#random = random;
    this.#repaint = repaint;
  }

  /** Nearest place of the line to (x, z): its distance and where along the line it is */
  spotOn(line: RideLine, x: number, z: number, options: SpotOptions = {}): { d: number; s: number } {
    const { heading = null, from = -1, reach = 1e5 } = options;
    const spot = spotOnLine(line, { x, z, heading }, { from, reach });
    return { d: spot.gap, s: spot.at };
  }

  /** Puts a bus on a line (or none) at a distance; the signs are painted again if the line is a new one */
  setLine(bus: BusCar, line: RideLine | null, at = 0): void {
    if (!line || bus.line?.L !== line) {
      bus.line = line ? ({ L: line, ref: line.ref, dest: line.dest } as LineState) : null;
      this.#repaint(bus, bus.line);
    }
    if (bus.line)
      Object.assign(bus.line, { s: at, served: null, wait: 0, look: 0, rem: null, lost: 0, astray: false });
  }

  /** Chooses a line that runs here in this heading; without one it is the wrong road for a bus */
  board(bus: BusCar, place: { x: number; z: number; heading: number }, any: boolean): boolean {
    const fit = fittingLines(this.lines, this.#kinds, bus.type.kind as keyof BusesContent['kinds'], place);
    if (!fit.length) {
      if (!any) return false;
      this.setLine(bus, null);
      return true;
    }
    const chosen = fit[Math.floor(this.#random() * fit.length)];
    if (chosen) this.setLine(bus, chosen.line as RideLine, chosen.spot.at);
    return true;
  }

  /** At a crossing: the exit that follows the line */
  follow<Item extends { next?: Exit } & Exit>(bus: BusCar, exits: readonly Item[]): Item | null {
    return bus.line ? exitToFollow(bus.line.L, bus.line.s, exits) : null;
  }

  /** The next stop from the front of the bus */
  nextStop(bus: BusCar) {
    const line = bus.line;
    return line && nextLineStop(line.L, { at: line.s, served: line.served }, bus.type.hl);
  }
}
