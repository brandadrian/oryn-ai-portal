import type { ThingPlace } from './thing-place';

const WOOD = 0x8a5a34;
const DARK_WOOD = 0x5a3a22;
const ROOF = 0x3f4a32;
const ROOF_LIGHT = 0xd9d2bd;
const IRON = 0x24211f;
const CHESTNUTS = [0x6b3a1f, 0x4a2712, 0x7a4625];
const STRIPES = 4;
const FLAPS = 8;
const WIDTH = 2.5;
const DEPTH = 1.5;
/** Tilt of the roof */
const SLOPE = 0.3;

function drawCounter(place: ThingPlace): void {
  place.box([0, 0.47, 0.3], [2.1, 0.94, 0.55], WOOD);
  place.box([0, 0.97, 0.32], [2.24, 0.06, 0.66], DARK_WOOD);
  for (let board = -4; board <= 4; board++)
    place.box([board * 0.23, 0.47, 0.58], [0.014, 0.92, 0.014], DARK_WOOD);
  for (const aside of [-1.08, 1.08])
    for (const out of [-0.5, 0.55]) place.box([aside, 1.18, out], [0.07, 2.36, 0.07], DARK_WOOD);
}

/** Striped cloth on two slopes, the gable looks to the square; a striped edge hangs at the front */
function drawRoof(place: ThingPlace): void {
  const stripe = DEPTH / STRIPES;
  for (let i = 0; i < STRIPES; i++)
    for (const side of [-1, 1])
      place.box(
        [side * 0.62, 2.56, (i + 0.5) * stripe - DEPTH / 2 + 0.05],
        [1.32, 0.04, stripe],
        i % 2 ? ROOF_LIGHT : ROOF,
        -side * SLOPE,
      );
  const flap = WIDTH / FLAPS;
  for (let i = 0; i < FLAPS; i++)
    place.box(
      [(i + 0.5) * flap - WIDTH / 2, 2.27, DEPTH / 2 + 0.05],
      [flap, 0.2, 0.03],
      i % 2 ? ROOF_LIGHT : ROOF,
    );
  place.box([0, 2.5, 0.59], [0.07, 0.4, 0.05], DARK_WOOD);
  place.box([0, 2.36, 0.59], [2.3, 0.07, 0.05], WOOD);
}

/** Drum for roasting with its pipe, a tray of chestnuts and paper bags */
function drawGoods(place: ThingPlace): void {
  place.cylinder([-0.55, 1.23, 0.3], [0.56, 0.46], IRON);
  place.cylinder([-0.55, 1.03, 0.3], [0.58, 0.05], 0xd8722a);
  place.cylinder([-0.55, 1.47, 0.3], [0.6, 0.04], 0x55585b);
  place.cylinder([-0.82, 1.95, 0.12], [0.09, 1.15], IRON);
  place.box([0.3, 1.02, 0.38], [0.7, 0.05, 0.36], DARK_WOOD);
  for (let i = 0; i < 24; i++)
    place.cylinder(
      [0.03 + (i % 6) * 0.108, 1.07, 0.27 + Math.floor(i / 6) * 0.075],
      [0.085, 0.06],
      CHESTNUTS[i % 3] ?? IRON,
    );
  for (let bag = 0; bag < 3; bag++) place.box([0.8 + bag * 0.1, 1.09, 0.34], [0.08, 0.18, 0.12], 0xb9915f);
}

/** Stall of wood at the entrance of the station, its counter to the square. The seller comes with FR-137. */
export function drawMarketStall(place: ThingPlace): void {
  drawCounter(place);
  drawRoof(place);
  drawGoods(place);
}
