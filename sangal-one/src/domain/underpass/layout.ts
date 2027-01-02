// Turns the description of an underpass into surfaces, openings and obstacles
import type { FurnitureContent, UnderpassContent, WayContent } from '../../content/schemas/underpasses';
import { clampToUnit, distanceBetween, LineFrame, type Point } from '../../shared/geometry';
import { createStrip, type Box, type LevelMap, type Prop, type Room, type Strip } from '../levels/level-map';

const PARAPET_HALF_THICKNESS = 0.12;
const PROP_REACH_M = 3;

/** Half sizes of the furniture that blocks the way, in and across the direction it faces */
const FURNITURE_SIZES: Partial<Record<FurnitureContent['type'], [halfLength: number, halfWidth: number]>> = {
  column: [0.34, 0.34],
  roundSeat: [1.15, 1.15],
  ticketMachine: [0.4, 0.9],
  recyclingBins: [0.3, 0.55],
  departureBoard: [0.15, 1.3],
  infoPillar: [0.2, 0.25],
  lockers: [0.35, 2.4],
  plant: [0.5, 0.5],
  table: [0.75, 0.75],
};

export interface UnderpassRoom extends Room {
  outline: readonly Point[];
}

/** Stairs or a ramp, from the underpass up to the ground */
export interface Way {
  content: WayContent;
  strip: Strip;
  /** False if the way ends under a roof, without an opening in the ground */
  isOpen: boolean;
}

export interface UnderpassLayout {
  rooms: UnderpassRoom[];
  ways: Way[];
  floors: (Room | Strip)[];
  holes: Box[];
  parapets: Box[];
  props: Prop[];
}

export const toPoint = ([x, z]: readonly [number, number]): Point => ({ x, z });

/** Height of the ground beside the opening. It changes evenly up to the upper end of the way. */
export function groundBeside({ content, strip }: Way, along: number): number {
  const { openFrom, edgeHeight } = content;
  const share = clampToUnit((along - openFrom) / (strip.length - openFrom || 1));
  return edgeHeight + (strip.endHeight - edgeHeight) * share;
}

function createRoom({ floor, name }: UnderpassContent, room: UnderpassContent['rooms'][number]) {
  const ring = Float32Array.from(room.outline.flat());
  return { ring, height: room.floor ?? floor, under: true, name, outline: room.outline.map(toPoint) };
}

function createWay(content: WayContent, name: string): Way {
  const from = toPoint(content.from);
  const to = toPoint(content.to);
  const strip = createStrip({
    from,
    to,
    startHeight: content.bottom,
    endHeight: content.top,
    halfWidth: content.width / 2,
    before: 0.9,
    after: 0.35,
    under: true,
    name,
  });
  return { content, strip, isOpen: content.openFrom < distanceBetween(from, to) - 0.1 };
}

/** The opening above a way, and the parapet on its sides and at its lower end. */
function openWay({ content: { openFrom }, strip }: Way): { hole: Box; parapets: Box[] } {
  const { frame, halfWidth } = strip;
  const halfLength = (strip.length - openFrom) / 2;
  const middle = openFrom + halfLength;
  const boxAt = (along: number, across: number, boxLength: number, boxWidth: number): Box => ({
    frame: frame.shifted(along, across),
    halfLength: boxLength,
    halfWidth: boxWidth,
  });
  return {
    hole: boxAt(middle, 0, halfLength, halfWidth),
    parapets: [
      boxAt(middle, -(halfWidth + 0.1), halfLength, PARAPET_HALF_THICKNESS),
      boxAt(middle, halfWidth + 0.1, halfLength, PARAPET_HALF_THICKNESS),
      boxAt(openFrom - 0.1, 0, PARAPET_HALF_THICKNESS, halfWidth + 0.2),
    ],
  };
}

function createOpening({ from, to, width }: UnderpassContent['openings'][number]): Box {
  const [start, end] = [toPoint(from), toPoint(to)];
  const { ux, uz } = LineFrame.between(start, end);
  const middle = { x: (start.x + end.x) / 2, z: (start.z + end.z) / 2 };
  return {
    frame: new LineFrame(middle, ux, uz),
    halfLength: distanceBetween(start, end) / 2,
    halfWidth: width / 2,
  };
}

function createProps({ furniture, floor }: UnderpassContent): Prop[] {
  return furniture.flatMap((item) => {
    const size = FURNITURE_SIZES[item.type];
    if (!size) return [];
    const frame = LineFrame.facing(item, item.turn ?? 0);
    return [{ frame, halfLength: size[0], halfWidth: size[1], y: floor }];
  });
}

export function createLayout(content: UnderpassContent): UnderpassLayout {
  const rooms = content.rooms.map((room) => createRoom(content, room));
  const ways = content.ways.map((way) => createWay(way, content.name));
  const openings = ways.filter(({ isOpen }) => isOpen).map(openWay);
  return {
    rooms,
    ways,
    floors: [...rooms, ...ways.map(({ strip }) => strip)],
    holes: [...openings.map(({ hole }) => hole), ...content.openings.map(createOpening)],
    parapets: openings.flatMap(({ parapets }) => parapets),
    props: createProps(content),
  };
}

export function addToLevels(layout: UnderpassLayout, levels: LevelMap): void {
  for (const room of layout.rooms) levels.addRoom(room, room.outline);
  for (const { strip } of layout.ways) levels.addStrip(strip);
  for (const hole of layout.holes) levels.addHole(hole);
  for (const parapet of layout.parapets) levels.addWall(parapet);
  for (const prop of layout.props) levels.addProp(prop, PROP_REACH_M);
}
