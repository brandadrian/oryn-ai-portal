// The measured houses of the old town as the game sees them, read without a browser
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { isInHouse, type Footprints } from '../../src/domain/city/footprints';

const FOLDER = 'public/data/2027/';
const SIGNATURE_BYTES = 8;
const PIXELS_PER_BYTE = 8;

function paeth(left: number, up: number, corner: number): number {
  const guess = left + up - corner;
  const [toLeft, toUp, toCorner] = [left, up, corner].map((value) => Math.abs(guess - value)) as [
    number,
    number,
    number,
  ];
  if (toLeft <= toUp && toLeft <= toCorner) return left;
  return toUp <= toCorner ? up : corner;
}

/** One row of the picture, which is stored as the difference to its neighbours */
function readRow(packed: Uint8Array, filter: number, above: Uint8Array): Uint8Array {
  const line = new Uint8Array(packed.length);
  packed.forEach((byte, i) => {
    const [left, up, corner] = [line[i - 1] ?? 0, above[i] ?? 0, above[i - 1] ?? 0];
    const added = [0, left, up, (left + up) >> 1, paeth(left, up, corner)][filter] ?? 0;
    line[i] = byte + added;
  });
  return line;
}

function readChunks(file: Buffer): [kind: string, body: Buffer][] {
  const chunks: [string, Buffer][] = [];
  for (let at = SIGNATURE_BYTES; at < file.length;) {
    const length = file.readUInt32BE(at);
    chunks.push([file.toString('latin1', at + 4, at + 8), file.subarray(at + 8, at + 8 + length)]);
    at += length + 12;
  }
  return chunks;
}

/** Only for pictures with one bit per pixel, such as footprints.png */
function readBitmap(path: string): Pick<Footprints, 'grid' | 'w' | 'h'> {
  const chunks = readChunks(readFileSync(path));
  const bodies = (kind: string) => chunks.filter(([name]) => name === kind).map(([, body]) => body);
  const header = Buffer.concat(bodies('IHDR'));
  const [columns, rows] = [header.readUInt32BE(0), header.readUInt32BE(4)];
  const bytes = inflateSync(Buffer.concat(bodies('IDAT')));
  const width = Math.ceil(columns / PIXELS_PER_BYTE);
  const grid = new Uint8Array(columns * rows);
  let line: Uint8Array = new Uint8Array(width);
  for (let row = 0; row < rows; row++) {
    const start = row * (width + 1);
    line = readRow(bytes.subarray(start + 1, start + 1 + width), bytes[start] ?? 0, line);
    for (let x = 0; x < columns; x++)
      grid[row * columns + x] = ((line[x >> 3] ?? 0) >> (PIXELS_PER_BYTE - 1 - (x % PIXELS_PER_BYTE))) & 1;
  }
  return { grid, w: columns, h: rows };
}

export function readFootprints(): (x: number, z: number) => boolean {
  const { area } = JSON.parse(readFileSync(`${FOLDER}city.json`, 'utf8')) as {
    area: [number, number, number, number];
  };
  const footprints = { ...readBitmap(`${FOLDER}footprints.png`), x0: area[0], z0: area[2] };
  return (x, z) => isInHouse(footprints, x, z);
}
