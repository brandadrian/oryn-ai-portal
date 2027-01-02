import type { MeshStandardMaterial } from 'three';
import { paintTexture, type Context } from '../rendering/canvas-texture';
import { createPlacedSurface } from '../rendering/materials';

export interface BoardRow {
  line: string;
  destination: string;
  due: string;
}

/** Which departures a board lists: the name of the stop for buses and for trains */
export interface BoardStops {
  bus?: string;
  /** Only the kerbs of this stop near these places, otherwise all with its name */
  kerbs?: readonly (readonly [x: number, z: number])[];
  train?: string;
}

export interface LiveBoard {
  stops: BoardStops;
  material: MeshStandardMaterial;
  /** What it shows now */
  rows: readonly BoardRow[];
  /** Paints the board again if something changed. `empty` is shown without any row */
  show: (rows: readonly BoardRow[], empty: string) => void;
}

/** All boards of the city that show live departures */
export const liveBoards: LiveBoard[] = [];

const WIDTH = 512;
const HEIGHT = 256;
const ROW = 58;

function paintBoard(context: Context, title: string, rows: readonly BoardRow[], empty: string): void {
  context.fillStyle = '#101418';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = '#b0213c';
  context.fillRect(0, HEIGHT - 52, WIDTH, 52);
  context.fillStyle = '#fff';
  context.textAlign = 'left';
  context.font = 'bold 36px Arial';
  context.fillText(title, 16, HEIGHT - 14, WIDTH - 32);
  context.fillStyle = '#ffc933';
  context.font = 'bold 40px Arial Narrow,Arial';
  if (!rows.length) context.fillText(empty, 16, 52, WIDTH - 32);
  rows.forEach(({ line, destination, due }, i) => {
    const y = 52 + i * ROW;
    context.fillText(line, 16, y, 76);
    context.fillText(destination, 104, y, 290);
    context.textAlign = 'right';
    context.fillText(due, WIDTH - 16, y, 100);
    context.textAlign = 'left';
  });
}

export function createLiveBoard(title: string, stops: BoardStops): LiveBoard {
  let context: Context | null = null;
  const texture = paintTexture(
    WIDTH,
    HEIGHT,
    (pen) => {
      context = pen;
      paintBoard(pen, title, [], '');
    },
    { keepCanvas: true },
  );
  let shown = '';
  const board: LiveBoard = {
    stops,
    material: createPlacedSurface(texture),
    rows: [],
    show: (rows, empty) => {
      board.rows = rows;
      const state = JSON.stringify([rows, empty]);
      if (!context || state === shown) return;
      shown = state;
      paintBoard(context, title, rows, empty);
      texture.needsUpdate = true;
    },
  };
  liveBoards.push(board);
  return board;
}

const shared = new Map<string, LiveBoard>();

/** The same board for everybody who asks for the same stop, for places that are drawn again and again */
export function sharedLiveBoard(title: string, stops: BoardStops): LiveBoard {
  const key = JSON.stringify([title, stops]);
  const board = shared.get(key) ?? createLiveBoard(title, stops);
  shared.set(key, board);
  return board;
}
