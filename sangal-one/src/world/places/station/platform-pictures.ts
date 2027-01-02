// Pictures of the platforms: one for the whole ground, one for everything with letters. Few pictures, few draw calls
import type { MeshStandardMaterial, Texture } from 'three';
import type { StationContent } from '../../../content/schemas/station';
import { createRandomFor, type Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { paintPosterInto } from './sign-pictures';

type Labels = StationContent['labels'];
type BusStop = StationContent['busStops'][number];
/** What is written on the signs */
export type SignTexts = Pick<StationContent, 'labels' | 'busStops'>;

/** Part of a picture: left, bottom, right, top, from 0 to 1 */
export type PicturePart = readonly [left: number, bottom: number, right: number, top: number];

const GROUND_PX = { width: 512, height: 1024 };
/** Metres along the tracks until the ground repeats */
export const GROUND_REPEAT_M = 4;
/** Metres across the tracks that the whole picture shows */
const GROUND_ACROSS_M = 9.6;
/** The flat top with its lines, measured from the edge; above it only asphalt */
const TOP_M = 3.3;
const SLAB_M = 0.48;
/** White ribs for the blind, in metres from the edge */
const RIBS_M = [0.6, 0.71, 0.82, 0.93];
const RIB_M = 0.06;
const FIELD_M = 0.56;
const FIELD_FROM_M = 5.8;
/** Ballast with its sleepers, the top part of the picture */
const BED_M = { from: 6.6, to: 9.5, sleepers: 7, sleeper: 0.26, length: 2.5, gauge: 1.48 };
const SEED = { ground: 1301, poster: 1302, boards: 1303 };

const shareUp = (metres: number): number => metres / GROUND_ACROSS_M;
const pxDown = (metres: number): number => GROUND_PX.height * (1 - shareUp(metres));
const PX_PER_M = GROUND_PX.height / GROUND_ACROSS_M;

/** Place in the ground picture: metres from the edge of the platform */
export const groundShare = (fromEdge: number): number => shareUp(Math.min(fromEdge, TOP_M));
/** Plain asphalt for the slope, `width` metres of it */
export const asphaltShares = (width: number): [number, number] => [
  shareUp(TOP_M - 0.3),
  shareUp(Math.min(TOP_M - 0.3 + width, FIELD_FROM_M - 0.1)),
];
/** Field of knobs where a guide line meets the white ribs */
export const KNOBS: PicturePart = [
  0,
  shareUp(FIELD_FROM_M),
  FIELD_M / GROUND_REPEAT_M,
  shareUp(FIELD_FROM_M + FIELD_M),
];
/** The ribs alone, for guide lines: bottom and top */
export const RIBS: readonly [number, number] = [shareUp(0.5), shareUp(0.97)];

/** Ballast with sleepers: bottom and top */
export const BED: readonly [number, number] = [shareUp(BED_M.from), shareUp(BED_M.to)];

function paintAsphalt(context: Context, fill: Fill, random: Random): void {
  const { width, height } = GROUND_PX;
  fill(0, 0, width, height, '#85827d');
  for (let stain = 0; stain < 40; stain++) {
    const radius = 12 + random() * 60;
    const [x, y] = [radius + random() * (width - 2 * radius), random() * height];
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    const tone = random() < 0.5 ? '#5f5c58' : '#a09c95';
    gradient.addColorStop(0, `${tone}2e`);
    gradient.addColorStop(1, `${tone}00`);
    fill(x - radius, y - radius, 2 * radius, 2 * radius, gradient);
  }
  for (let stone = 0; stone < 2600; stone++)
    fill(random() * width, random() * height, 2, 2, random() < 0.5 ? '#6a676366' : '#aeaaa366');
}

function paintEdgeSlabs(fill: Fill): void {
  const { width } = GROUND_PX;
  const inside = pxDown(SLAB_M);
  fill(0, inside, width, GROUND_PX.height - inside, '#bdb8ad');
  fill(0, inside, width, 2, '#6b6862');
  for (const joint of [0, width / 2]) fill(joint, inside, 3, GROUND_PX.height - inside, '#7d7a73');
  // Ribs against slipping close to the edge
  for (const metres of [0.08, 0.13, 0.18]) fill(0, pxDown(metres), width, 2, '#99948a');
}

function paintRibs(fill: Fill): void {
  for (const metres of RIBS_M) {
    fill(0, pxDown(metres) - 1, GROUND_PX.width, RIB_M * PX_PER_M + 3, '#6f6c67');
    fill(0, pxDown(metres), GROUND_PX.width, RIB_M * PX_PER_M, '#e9e6dd');
  }
}

function paintKnobs(context: Context): void {
  const size = (FIELD_M / GROUND_REPEAT_M) * GROUND_PX.width;
  const top = pxDown(FIELD_FROM_M + FIELD_M);
  context.fillStyle = '#e9e6dd';
  for (let column = 0; column < 6; column++)
    for (let row = 0; row < 6; row++) {
      context.beginPath();
      context.ellipse(
        ((column + 0.5) * size) / 6,
        top + ((row + 0.5) * FIELD_M * PX_PER_M) / 6,
        size / 16,
        (FIELD_M * PX_PER_M) / 16,
        0,
        0,
        7,
      );
      context.fill();
    }
}

function paintBed(fill: Fill, random: Random): void {
  const { width } = GROUND_PX;
  const top = pxDown(BED_M.to + 0.1);
  const height = pxDown(BED_M.from - 0.1) - top;
  fill(0, top, width, height, '#6f675d');
  for (let stone = 0; stone < 6000; stone++) {
    const size = 3 + random() * 6;
    const tone = Math.floor(70 + random() * 90);
    const color = `rgb(${tone + 6},${tone},${tone - 9})`;
    fill(random() * width, top + random() * (height - size), size, size * 0.8, color);
  }
  const middle = (BED_M.from + BED_M.to) / 2;
  const step = width / BED_M.sleepers;
  const thick = (BED_M.sleeper / GROUND_REPEAT_M) * width;
  const start = pxDown(middle + BED_M.length / 2);
  const long = BED_M.length * PX_PER_M;
  for (let sleeper = 0; sleeper < BED_M.sleepers; sleeper++) {
    const left = (sleeper + 0.5) * step - thick / 2;
    fill(left - 2, start - 3, thick + 5, long + 6, '#3b3631');
    fill(left, start, thick, long, '#a39d92');
    fill(left, start, 3, long, '#bdb7ab');
    for (const side of [-1, 1]) {
      const rail = pxDown(middle + (side * BED_M.gauge) / 2);
      fill(left + 2, rail - 0.15 * PX_PER_M, thick - 4, 0.3 * PX_PER_M, '#8a7461');
      fill(left + thick / 2 - 6, rail - 0.12 * PX_PER_M, 12, 0.24 * PX_PER_M, '#4b4038');
    }
  }
}

const paintGround = (random: Random): Texture =>
  paintTexture(GROUND_PX.width, GROUND_PX.height, (context, fill) => {
    paintAsphalt(context, fill, random);
    paintEdgeSlabs(fill);
    paintRibs(fill);
    paintKnobs(context);
    paintBed(fill, random);
    addGrain(context, 20, random);
  });

const SIGNS_PX = 512;
const LETTERS = 'ABCDEF';
const CELL_PX = 80;
const MACHINE_PX = { width: 176, height: 320 };
const BIN_PX = { left: 192, size: 72 };
const POSTER_PX = { left: 192, top: 90, scale: 0.625 };
/** Two times two displays of the bus stops, in the order of the content */
const DISPLAY_PX = { left: 192, top: 250, width: 160, height: 91 };
const STELE_PX = { top: 320, width: 176, height: 112 };
const BIN_COLORS = ['#3b4145', '#2c62b8', '#8a8f93', '#d9a521'];

const partOf = (left: number, top: number, width: number, height: number): PicturePart => [
  left / SIGNS_PX,
  1 - (top + height) / SIGNS_PX,
  (left + width) / SIGNS_PX,
  1 - top / SIGNS_PX,
];

const displayAt = (number: number): [left: number, top: number] => [
  DISPLAY_PX.left + (number % 2) * DISPLAY_PX.width,
  DISPLAY_PX.top + Math.floor(number / 2) * DISPLAY_PX.height,
];

/** Where each sign is in the picture of the signs */
export const signPart = {
  sector: (letter: string): PicturePart =>
    partOf(Math.max(0, LETTERS.indexOf(letter)) * CELL_PX, SIGNS_PX - CELL_PX, CELL_PX, CELL_PX),
  machine: partOf(0, 0, MACHINE_PX.width, MACHINE_PX.height),
  poster: partOf(POSTER_PX.left, POSTER_PX.top, 512 * POSTER_PX.scale, 256 * POSTER_PX.scale),
  display: (number: number): PicturePart => partOf(...displayAt(number), DISPLAY_PX.width, DISPLAY_PX.height),
  stele: partOf(0, STELE_PX.top, STELE_PX.width, STELE_PX.height),
  bin: (number: number): PicturePart =>
    partOf(BIN_PX.left + number * BIN_PX.size, 0, BIN_PX.size, BIN_PX.size),
};

/** Front of a ticket machine: blue head, screen, slots for card, coins and tickets */
function paintMachine(context: Context, fill: Fill, word: string): void {
  const { width, height } = MACHINE_PX;
  fill(0, 0, width, height, '#c9cdd0');
  fill(0, 0, width, 46, '#1b4fa0');
  context.fillStyle = '#fff';
  context.font = 'bold 30px Arial';
  context.textAlign = 'center';
  context.fillText(word, width / 2, 34, width - 16);
  fill(14, 62, 108, 92, '#15191c');
  fill(19, 67, 98, 82, '#e9f0f5');
  fill(19, 67, 98, 16, '#1b4fa0');
  for (let row = 0; row < 3; row++)
    for (let column = 0; column < 2; column++)
      fill(24 + column * 46, 89 + row * 19, 42, 14, row ? '#b9cbe0' : '#e0b23a');
  fill(132, 66, 32, 52, '#2a2f33');
  for (let key = 0; key < 9; key++) fill(136 + (key % 3) * 9, 72 + Math.floor(key / 3) * 11, 7, 8, '#cfd4d7');
  fill(132, 128, 32, 7, '#101316');
  fill(140, 146, 14, 3, '#101316');
  fill(30, 176, 116, 40, '#22272b');
  fill(36, 182, 104, 28, '#0d0f11');
  fill(0, 236, width, 2, '#8d9296');
  fill(0, height - 18, width, 18, '#6d7276');
}

/** Display of a bus stop: number of the line in its colour and where it goes */
function paintDisplay(context: Context, fill: Fill, { lines }: BusStop, number: number): void {
  const [left, top] = displayAt(number);
  fill(left, top, DISPLAY_PX.width, DISPLAY_PX.height, '#14181b');
  context.font = 'bold 15px Arial';
  lines.forEach(({ line, to, color }, row) => {
    const y = top + 7 + row * 27;
    fill(left + 6, y, 32, 21, color);
    context.fillStyle = '#fff';
    context.textAlign = 'center';
    context.strokeStyle = '#000';
    context.lineWidth = 2.5;
    context.strokeText(line, left + 22, y + 16, 28);
    context.fillText(line, left + 22, y + 16, 28);
    context.textAlign = 'left';
    context.fillStyle = '#ffb33c';
    context.fillText(to, left + 44, y + 16, 112);
  });
}

function paintStele(context: Context, fill: Fill, { title, places }: Labels['stele']): void {
  const { top, width, height } = STELE_PX;
  fill(0, top, width, height, '#3a2325');
  fill(0, top + 27, width, 2, '#e8e2d8');
  context.fillStyle = '#fff';
  context.textAlign = 'left';
  context.font = 'bold 20px Arial';
  context.fillText(title, 10, top + 21, width - 20);
  context.font = '16px Arial';
  places.forEach((place, row) => {
    context.fillText(place, 10, top + 47 + row * 19, width - 20);
  });
}

const paintSigns = ({ labels, busStops }: SignTexts): Texture =>
  paintTexture(SIGNS_PX, SIGNS_PX, (context, fill) => {
    fill(0, 0, SIGNS_PX, SIGNS_PX, '#1b4fa0');
    paintMachine(context, fill, labels.ticketMachine);
    context.textAlign = 'center';
    labels.bins.forEach((word, i) => {
      const left = BIN_PX.left + i * BIN_PX.size;
      fill(left, 0, BIN_PX.size, BIN_PX.size, BIN_COLORS[i] ?? '');
      fill(left + 12, 30, BIN_PX.size - 24, 22, '#0d0f11');
      context.fillStyle = '#fff';
      context.font = 'bold 17px Arial';
      context.fillText(word, left + BIN_PX.size / 2, 20, BIN_PX.size - 8);
    });
    busStops.forEach((stop, number) => {
      paintDisplay(context, fill, stop, number);
    });
    paintStele(context, fill, labels.stele);
    context.textAlign = 'center';
    context.fillStyle = '#fff';
    context.font = 'bold 62px Arial';
    for (let i = 0; i < LETTERS.length; i++)
      context.fillText(LETTERS.charAt(i), (i + 0.5) * CELL_PX, SIGNS_PX - 18);
    context.textAlign = 'left';
    context.translate(POSTER_PX.left, POSTER_PX.top);
    context.scale(POSTER_PX.scale, POSTER_PX.scale);
    paintPosterInto(context, fill, createRandomFor(SEED.poster), labels);
  });

/** Painted boards under a roof, they run along the tracks */
const paintBoards = (random: Random): Texture =>
  paintTexture(128, 128, (context, fill) => {
    for (let board = 0; board < 8; board++) {
      const tone = Math.floor(188 + random() * 16);
      fill(0, board * 16, 128, 16, `rgb(${tone},${tone - 7},${tone - 24})`);
      fill(0, board * 16, 128, 1.5, '#7d7565');
    }
    addGrain(context, 12, random);
  });

export interface PlatformMaterials {
  platformGround: MeshStandardMaterial;
  platformSigns: MeshStandardMaterial;
  roofBoards: MeshStandardMaterial;
}

/** With random numbers of their own, so that the rest of the city looks as before */
export const createPlatformMaterials = (texts: SignTexts): PlatformMaterials => ({
  platformGround: createSurface(paintGround(createRandomFor(SEED.ground))),
  platformSigns: createSurface(paintSigns(texts)),
  roofBoards: createSurface(paintBoards(createRandomFor(SEED.boards))),
});
