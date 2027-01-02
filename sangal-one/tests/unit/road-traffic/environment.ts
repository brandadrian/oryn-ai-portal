/* eslint-disable id-length -- stand-ins written like the former scripts they replace, removed with src/legacy */
// Stand-ins for the running game, so that the road traffic can run in Node with the real city data.
// Used by the comparison of the road traffic before and after the move to TypeScript (plan-005, stage 5).
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { isInOutline } from '../../../src/shared/geometry';
import { createRandom } from '../../../src/shared/random';

const DATA = 'public/data/2027/';
const CORE = [-345, 225, -415, 254] as const;

/** A solid block of 7 by 7 m every 37 m, so that lanes have to find their way around something. */
export const isBlocked = (x: number, z: number): boolean => {
  const i = Math.floor((x + 1000) / 37);
  const j = Math.floor((z + 1000) / 37);
  const u = x + 1000 - i * 37;
  const w = z + 1000 - j * 37;
  return (i * 7 + j * 3) % 5 === 0 && u > 12 && u < 19 && w > 12 && w < 19;
};

export interface Tile {
  key: string;
  i: number;
  j: number;
  x0: number;
  z0: number;
  cx: number;
  cz: number;
  ground: Int16Array;
  roads: [string, string, number | null, number | null, number[]][];
  rails: [string, number[]][];
  areas: [string, number[][]][];
  houses: { f: number[][] }[];
  over: number[][];
  trees: [number, number, number][];
  solids: [number, number, number, number, Float32Array][];
  trunks: [number, number, number][];
  group: T.Group;
  life?: unknown;
  lines?: unknown;
}

const index = JSON.parse(readFileSync(DATA + 'tiles/index.json', 'utf8')) as {
  origin: [number, number];
  tile: number;
  step: number;
  n: number;
  area: [number, number, number, number];
  tiles: [number, number, number][];
};

export const districts = {
  ...index,
  tiles: new Map<string, Tile>(),
  known: new Map(index.tiles.map(([i, j, n]) => [`${i},${j}`, n])),
  near: '',
};

export function tileKey(x: number, z: number): string {
  const [x0, z0] = districts.origin;
  return `${Math.floor((x - x0) / districts.tile)},${Math.floor((z - z0) / districts.tile)}`;
}
export const inCore = (x: number, z: number): boolean =>
  x >= CORE[0] && x <= CORE[1] && z >= CORE[2] && z <= CORE[3] + 0;
export function tileDistance(t: { cx: number; cz: number }, x: number, z: number): number {
  const h = districts.tile / 2;
  return Math.hypot(Math.max(0, Math.abs(x - t.cx) - h), Math.max(0, Math.abs(z - t.cz) - h));
}
export function tileHeight(t: Tile, x: number, z: number): number {
  const { step, n } = districts;
  const i = Math.min(Math.max((x - t.x0) / step, 0), n - 1.001);
  const j = Math.min(Math.max((z - t.z0) / step, 0), n - 1.001);
  const a = Math.floor(i);
  const b = Math.floor(j);
  const u = i - a;
  const v = j - b;
  const k = b * n + a;
  const h = t.ground;
  const at = (m: number) => h[m] ?? 0;
  return (
    (u + v <= 1
      ? at(k) + (at(k + 1) - at(k)) * u + (at(k + n) - at(k)) * v
      : at(k + n + 1) + (at(k + n) - at(k + n + 1)) * (1 - u) + (at(k + 1) - at(k + n + 1)) * (1 - v)) / 100
  );
}
export function tilesAround(x: number, z: number, d: number): string[] {
  const [x0, z0] = districts.origin;
  const s = districts.tile;
  const out: [number, string][] = [];
  for (let i = Math.floor((x - d - x0) / s); i <= Math.floor((x + d - x0) / s); i++)
    for (let j = Math.floor((z - d - z0) / s); j <= Math.floor((z + d - z0) / s); j++) {
      const l = tileDistance({ cx: x0 + (i + 0.5) * s, cz: z0 + (j + 0.5) * s }, x, z);
      if (l <= d && districts.known.has(`${i},${j}`)) out.push([l, `${i},${j}`]);
    }
  return out.sort((a, b) => a[0] - b[0]).map((e) => e[1]);
}
export function outside(x: number, z: number): boolean {
  const [a, b, c, d] = districts.area;
  return (
    x < a + 150 ||
    x > b - 150 ||
    z < c + 150 ||
    z > d - 150 ||
    (!inCore(x, z) && !districts.tiles.get(tileKey(x, z))?.ground)
  );
}
export const inRing = isInOutline;

/** Reads the tiles around a place from the files of the game, as districts.js does. */
export function loadTilesAround(x: number, z: number, d: number): void {
  for (const key of tilesAround(x, z, d)) {
    if (districts.tiles.has(key)) continue;
    const [i = 0, j = 0] = key.split(',').map(Number);
    const buffer = readFileSync(`${DATA}tiles/t${i}_${j}.tile`);
    const bytes = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    const n = new DataView(bytes).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, n))) as Partial<Tile>;
    const s = districts.tile;
    const x0 = districts.origin[0] + i * s;
    const z0 = districts.origin[1] + j * s;
    const t = { key, i, j, x0, z0, cx: x0 + s / 2, cz: z0 + s / 2, group: new T.Group(), ...head } as Tile;
    t.ground = new Int16Array(bytes, 4 + n, districts.n * districts.n);
    const world = (r: number[]): Tile['solids'][number] => {
      const q = new Float32Array(r.length);
      const b = [1e9, -1e9, 1e9, -1e9];
      for (let k = 0; k < r.length; k += 2) {
        const px = (q[k] = t.cx + (r[k] ?? 0) / 100);
        const pz = (q[k + 1] = t.cz + (r[k + 1] ?? 0) / 100);
        b[0] = Math.min(b[0] ?? 0, px);
        b[1] = Math.max(b[1] ?? 0, px);
        b[2] = Math.min(b[2] ?? 0, pz);
        b[3] = Math.max(b[3] ?? 0, pz);
      }
      return [b[0] ?? 0, b[1] ?? 0, b[2] ?? 0, b[3] ?? 0, q];
    };
    t.solids = [...t.houses.flatMap((h) => h.f), ...t.over].map(world);
    t.trunks = t.trees.map(([tx, tz, h]) => [t.cx + tx / 100, t.cz + tz / 100, (0.16 + h * 0.00017) * 0.8]);
    districts.tiles.set(key, t);
  }
}

export const oldTown = JSON.parse(readFileSync(DATA + 'old-town.json', 'utf8')) as {
  buildings_roads: unknown[];
};

export const game = {
  x: -60,
  z: -60,
  a: 0,
  cx: -70,
  cz: -40,
  ca: 0.3,
  drive: false,
  ride: null as unknown,
  passenger: null as unknown,
  v: 0,
  slide: 0,
  steerNow: 0,
  pitch: 0,
  ground: (x: number, z: number): number => 0.01 * x - 0.02 * z + Math.sin(x * 0.05) * 0.3,
  busHelp: (): string => '',
  busButtons: (): void => undefined,
};

export const camera = new T.PerspectiveCamera(60, 1.6, 0.1, 2000);
camera.position.set(-60, 3, -50);
camera.rotation.set(0, 0.4, 0);

export const keys = new Set<string>();
export const key = (...codes: string[]): boolean => codes.some((code) => keys.has(code));

/** Everything the legacy code and the new code hand to `S.add` and `tex`. */
export const added: unknown[] = [];
export const paintings: unknown[][] = [];

function recordingContext(width: number, height: number) {
  const calls: unknown[] = [];
  paintings.push(calls);
  return new Proxy(
    {},
    {
      get(_target, name) {
        if (name === 'getImageData') return () => ({ data: new Uint8ClampedArray(width * height * 4) });
        if (name === 'measureText') return (text: string) => ({ width: text.length * 10 });
        return (...args: unknown[]) => calls.push([name, ...args]);
      },
      set(_target, name, value) {
        calls.push(['=', name, value]);
        return true;
      },
    },
  );
}

/** Paints into a recording canvas, the calls are the fingerprint of the picture. */
export function tex(width: number, height: number, paint: (g: unknown, f: unknown) => void): null {
  const g = recordingContext(width, height) as { fillStyle: string; fillRect: (...a: number[]) => void };
  paint(g, (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  });
  return null;
}

export function installBrowser(): void {
  const element = () => ({
    classList: { add: () => 0, remove: () => 0, toggle: () => 0, contains: () => false },
    style: {},
    hidden: true,
    textContent: '',
    width: 0,
    height: 0,
    getContext(this: { width: number; height: number }) {
      return recordingContext(this.width, this.height);
    },
  });
  Object.assign(globalThis, {
    document: {
      createElement: element,
      body: { append: () => 0 },
      documentElement: element(),
      getElementById: element,
      querySelector: element,
    },
    addEventListener: () => 0,
  });
  let now = 0;
  globalThis.performance.now = () => (now += 0.5);
}

export function seedRandom(seed: number): void {
  Math.random = createRandom(seed);
}

const round = (v: number) => Math.round(v * 1e4) / 1e4;

/** Rounds every number, so that the fingerprint does not depend on the last digits of float operations. */
export function rounded(value: unknown): unknown {
  if (typeof value === 'number') return round(value);
  if (ArrayBuffer.isView(value)) return Array.from(value as unknown as ArrayLike<number>, round);
  if (Array.isArray(value)) return value.map(rounded);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rounded(v)]));
  return value;
}

export function geometryPrint(geometry: T.BufferGeometry): unknown {
  const attributes = Object.entries(geometry.attributes).map(([name, a]) => [name, rounded(a.array)]);
  return { attributes, index: geometry.index ? Array.from(geometry.index.array) : null };
}
