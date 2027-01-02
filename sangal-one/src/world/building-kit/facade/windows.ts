import { Color } from 'three';
import type { FacadeSite } from './facade-site';

/** Middle and size of a window */
export interface Opening {
  along: number;
  up: number;
  width: number;
  height: number;
  /** Distance of the glass from the wall */
  out?: number;
}

const WHITE = 0xffffff;
const GLASS_OUT_M = 0.04;
const SHUTTERS = ['shutter', 'shutterFar'] as const;

/** Columns of windows, all with the same distance */
export interface Columns {
  count: number;
  step: number;
  windowWidth: number;
  /** Middle of a column, seen from the middle of the wall */
  at: (column: number) => number;
}

export function divideIntoColumns({ frame, style }: FacadeSite): Columns {
  const count = Math.max(1, Math.floor((frame.length - 0.5) / style.axis));
  const step = frame.length / count;
  return {
    count,
    step,
    windowWidth: Math.min(style.windowWidth, step * 0.52),
    at: (column) => (column + 0.5) * step - frame.length / 2,
  };
}

/** One window without shutters: glass with or without a curtain, each pane a little lighter or darker. */
export function drawWindow(site: FacadeSite, opening: Opening): void {
  const { frame, style } = site;
  const { along, up, width, height, out = GLASS_OUT_M } = opening;
  const light = 0.72 + style.random() * 0.28;
  const tint = new Color(light, light, light).getHex();
  const size = [width, height, 1] as const;
  const kind = style.random() < 0.45 ? 'curtain' : 'pane';
  if (isNextLit(site)) drawLight(site, opening, out);
  else frame.part(kind, [along, up, out], size, tint);
  frame.part('frame', [along, up, out - 0.025], size, style.stone);
  frame.part('sash', [along, up, out - 0.025], size, style.sash ?? WHITE);
  frame.part('frameFar', [along, up, out], size, style.stone);
  if (out === GLASS_OUT_M) site.openings.push(opening);
}

const isNextLit = ({ kit: { cityLook }, random }: FacadeSite): boolean =>
  cityLook !== undefined && random() < cityLook.lit;

/** Joined with all other lit windows, so it takes no draw call of its own. */
function drawLight({ frame, kit }: FacadeSite, { along, up, width, height }: Opening, out: number): void {
  const [across, upwards] = [width / 2, height / 2];
  frame.face(kit.materials.lit, [along - across, along + across], [up - upwards, up + upwards], out);
}

/** One window of an upper floor, or a group of them, with shutters and a small roof if the house has them. */
export function drawFloorWindow(site: FacadeSite, step: number, opening: Opening): void {
  const { frame, style } = site;
  const { along, up, width, height } = opening;
  if (style.group && style.group > 1) {
    drawWindowGroup(site, step, opening, style.group);
    return;
  }
  drawWindow(site, opening);
  if (style.hasHoods) frame.part('hood', [along, up + height / 2 + 0.13, 0], [width, 1, 1], style.stone);
  if (style.shutter && step > width * 2.05)
    drawShutters(site, opening, width * 0.62 + width * 0.26, width * 0.5);
}

function drawWindowGroup(site: FacadeSite, step: number, opening: Opening, count: number): void {
  const { along, width } = opening;
  const distance = Math.min(width * 0.86 + 0.12, (step * 0.8) / count);
  for (let i = 0; i < count; i++) {
    const middle = along + (i - (count - 1) / 2) * distance;
    drawWindow(site, { ...opening, along: middle, width: distance - 0.13 });
  }
  if (site.style.shutter && step > distance * count + width)
    drawShutters(site, opening, (distance * count) / 2 + 0.3, 0.5);
}

function drawShutters({ frame, style }: FacadeSite, opening: Opening, distance: number, width: number): void {
  const { along, up, height } = opening;
  for (const side of [-1, 1])
    for (const kind of SHUTTERS)
      frame.part(
        kind,
        [along + side * distance, up, 0.025],
        [width, height * 1.02, 1],
        style.shutter ?? WHITE,
      );
}
