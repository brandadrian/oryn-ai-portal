// Halls, shops and large buildings: bands of windows, gates and an edge of the roof instead of single windows
import { Color } from 'three';
import { createRandomFor } from '../../../shared/random';
import type { BuildingKit } from '../../building-kit/building-kit';
import type { CityBatch } from '../../building-kit/city-batch';
import { WallFrame, type WallLine } from '../../building-kit/wall-frame';
import type { HouseView } from './tile-view';

export interface HallWall extends WallLine {
  isAtStreet: boolean;
  /** Stands on a lower part, so it has no gates */
  isRaised: boolean;
}

interface Hall {
  frame: WallFrame;
  isOffice: boolean;
  hasShops: boolean;
  floorHeight: number;
  fields: number;
  fieldWidth: number;
}

const GLASS = { pane: 0xd5dee2, shop: 0xdfe8ea, frame: 0x3a3f42, bar: 0x4a5054, sill: 0xb9bcbb };
const GATE = { face: 0x7f878b, groove: 0x62696d };
const PLINTH_COLOR = 0x86847e;
const SIGN = { ground: '#2f3638', text: '#ffffff' };
const LOWEST_M = 2.6;
const NARROWEST_M = 2.5;

const middleOfField = ({ fieldWidth, frame }: Hall, field: number): number =>
  (field + 0.5) * fieldWidth - frame.length / 2;

function drawGate({ frame, fieldWidth }: Hall, along: number): void {
  const width = Math.min(4, fieldWidth * 0.75);
  frame.part('part', [along, 1.9, 0.06], [width, 3.2, 0.1], GATE.face);
  for (let groove = 1; groove < 5; groove++)
    frame.part('trim', [along, groove * 0.64 + 0.2, 0.08], [width, 0.04, 0.05], GATE.groove);
}

const windowSizeOf = ({ floorHeight, isOffice }: Hall): number =>
  Math.min(floorHeight * 0.5, isOffice ? 1.75 : 1.25);

/** Shop windows, or gates with a window between them */
function drawGroundFloor(hall: Hall): void {
  const { frame, fieldWidth, floorHeight } = hall;
  const height = Math.min(floorHeight - 0.5, 3.1);
  for (let field = 0; field < hall.fields; field++) {
    const along = middleOfField(hall, field);
    if (hall.hasShops || hall.isOffice) {
      frame.part('pane', [along, height / 2 + 0.3, 0.06], [fieldWidth * 0.93, height, 1], GLASS.shop);
      frame.part('part', [along - fieldWidth / 2, height / 2 + 0.3, 0.09], [0.1, height, 0.1], GLASS.frame);
    } else if (field % 2 === 0) drawGate(hall, along);
    else
      frame.part(
        'pane',
        [along, floorHeight * 0.56, 0.05],
        [fieldWidth * 0.6, windowSizeOf(hall), 1],
        GLASS.pane,
      );
  }
}

function drawWindowBand(hall: Hall, floor: number): void {
  const { frame, fieldWidth, floorHeight } = hall;
  const up = floor * floorHeight + floorHeight * 0.56;
  const height = windowSizeOf(hall);
  const width = fieldWidth * (hall.isOffice ? 0.9 : 0.94);
  for (let field = 0; field < hall.fields; field++) {
    const along = middleOfField(hall, field);
    frame.part('pane', [along, up, 0.05], [width, height, 1], GLASS.pane);
    frame.part('trim', [along - fieldWidth / 2 + 0.02, up, 0.08], [0.09, height, 0.08], GLASS.bar);
  }
  frame.part('part', [0, up - height / 2 - 0.06, 0.1], [frame.length, 0.1, 0.16], GLASS.sill);
}

function drawSign({ frame, floorHeight }: Hall, name: string, kit: BuildingKit): void {
  const half = Math.min(9, frame.length * 0.5) / 2;
  const up = Math.min(frame.height - 0.9, floorHeight + 0.1);
  const material = kit.signs.get(name, SIGN.ground, SIGN.text);
  frame.face(material, [-half, half], [up - 0.45, up + 0.45], 0.2);
}

function measureHall(frame: WallFrame, { id, shops }: HouseView): Hall & { floors: number } {
  const { length, height } = frame;
  const isOffice = createRandomFor(Number(id) + 3)() < 0.45;
  const floors = Math.max(1, Math.floor((height - 0.6) / 3.5));
  const fields = Math.max(1, Math.round(length / (isOffice ? 2.1 : 5.4)));
  return {
    frame,
    isOffice,
    hasShops: Boolean(shops),
    floors,
    floorHeight: (height - 0.5) / floors,
    fields,
    fieldWidth: length / fields,
  };
}

const hasGroundFloor = ({ frame, hasShops }: Hall, { isRaised, isAtStreet }: HallWall): boolean =>
  !isRaised && (hasShops || isAtStreet) && frame.length > 6;

export function drawHallFacade(kit: BuildingKit, batch: CityBatch, house: HouseView, wall: HallWall): void {
  const frame = new WallFrame(batch, wall);
  const { length, height } = frame;
  if (length < NARROWEST_M || height < LOWEST_M) return;
  const hall = measureHall(frame, house);
  const dark = new Color(house.color).multiplyScalar(0.55).getHex();
  frame.part('part', [0, height - 0.22, 0.14], [length + 0.1, 0.44, 0.28], dark);
  frame.part('part', [0, 0.22, 0.05], [length, 0.44, 0.12], PLINTH_COLOR);
  const hasGround = hasGroundFloor(hall, wall);
  for (let floor = 0; floor < hall.floors; floor++)
    if (floor === 0 && hasGround) drawGroundFloor(hall);
    else drawWindowBand(hall, floor);
  const shop = house.shops?.[0];
  if (shop !== undefined && wall.isAtStreet && length > 8) drawSign(hall, shop, kit);
}
