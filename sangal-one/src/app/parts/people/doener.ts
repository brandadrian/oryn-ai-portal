// Inside the Haus des Döners: the room is there while the player is near, and the man greets whoever comes in (FR-133)
// Rules: src/domain/people/shop-host.ts, room: src/world/places/doener/, man: src/world/people/doener-man.ts
import { createStrip } from '../../../domain/levels/level-map';
import { readingSeconds } from '../../../domain/phone/phone-call';
import { ShopHost } from '../../../domain/people/shop-host';
import { LineFrame } from '../../../shared/geometry';
import { addKnife, createDoenerMan, greetingPose, workingPose } from '../../../world/people/doener-man';
import { DOOR, FURNITURE, HOST, ROOM, ShopPlace } from '../../../world/places/doener/layout';
import { ShopRoom } from '../../../world/places/doener/shop-room';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** The room is built at this distance from the door and removed at the larger one */
const BUILD_M = 60;
const REMOVE_M = 90;
/** He has more draw calls than the room, and from further away nobody sees him through the window */
const SHOW_MAN_M = 30;
const VOICE_RANGE_M = 14;
const WAVE_S = 2.2;
/** The way through the door begins this far before the front */
const DOOR_OUTSIDE_M = 0.7;
const GROUND_GAP_M = 0.01;

/** The floor can be walked on although a house stands there. Furniture is in the way. */
function openToPlayer(place: ShopPlace, name: string): void {
  const { levels } = parts.decks;
  const middle = (ROOM.left + ROOM.right) / 2;
  levels.addStrip(
    createStrip({
      name,
      under: true,
      from: place.pointAt(middle, ROOM.front),
      to: place.pointAt(middle, ROOM.back),
      startHeight: place.floor,
      endHeight: place.floor,
      halfWidth: (ROOM.right - ROOM.left) / 2,
    }),
  );
  const door = (DOOR.from + DOOR.to) / 2;
  const outside = place.pointAt(door, -DOOR_OUTSIDE_M);
  levels.addStrip(
    createStrip({
      under: true,
      from: outside,
      to: place.pointAt(door, 0),
      startHeight: game.ground(outside.x, outside.z) + GROUND_GAP_M,
      endHeight: place.floor,
      halfWidth: (DOOR.to - DOOR.from) / 2,
      after: ROOM.front + 0.05,
    }),
  );
  for (const { along, depth } of FURNITURE) {
    const [halfLength, halfWidth] = [(along[1] - along[0]) / 2, (depth[1] - depth[0]) / 2];
    const centre = place.pointAt(along[0] + halfLength, depth[0] + halfWidth);
    const frame = new LineFrame(centre, place.frame.ux, place.frame.uz);
    levels.addProp({ frame, halfLength, halfWidth, y: place.floor }, halfLength + halfWidth);
  }
}

function createMan(place: ShopPlace) {
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  const man = createDoenerMan(kit, plainFace[0]);
  addKnife(kit, man);
  const { x, z } = place.pointAt(HOST.along, HOST.depth);
  man.group.position.set(x, place.floor, z);
  /** From the counter to the guests */
  const toGuests = Math.atan2(-place.frame.ux, -place.frame.uz);
  const body = { group: man.group, yaw: toGuests };
  let waving = 0;
  let time = 0;
  return {
    greet: (line: string): void => {
      waving = WAVE_S;
      kit.talk(man, line, readingSeconds(line) * 1000);
      parts.voices.sayLine(line, x, z, VOICE_RANGE_M);
    },
    update: (seconds: number, isShown: boolean, isInside: boolean): void => {
      man.group.visible = isShown;
      if (!isShown) return;
      time += seconds;
      waving = Math.max(0, waving - seconds);
      const facing = isInside ? Math.atan2(game.x - x, game.z - z) : toGuests;
      kit.turnTo(body, facing, seconds);
      kit.bend(man, waving ? greetingPose(time) : workingPose(time), seconds);
    },
  };
}

export function setup(): void {
  const { doener } = content;
  const place = new ShopPlace(doener);
  openToPlayer(place, doener.name);
  const door = place.pointAt((DOOR.from + DOOR.to) / 2, 0);
  const man = createMan(place);
  const host = new ShopHost(doener.host.greetings, man.greet);
  let room: ShopRoom | null = null;

  const update = (seconds: number): void => {
    const distance = Math.hypot(game.x - door.x, game.z - door.z);
    if (!room && distance < BUILD_M) {
      room = new ShopRoom(doener, place);
      parts.renderer.S.add(room.group);
    } else if (room && distance > REMOVE_M) {
      room.dispose();
      room = null;
    }
    const isInside = !game.drive && place.isInside(game);
    man.update(seconds, distance < SHOW_MAN_M, isInside);
    host.update(seconds, { isInside, distance, canSpeak: !parts.voices.isSomebodySpeaking() });
    room?.update(seconds);
  };

  // Runs with the player, once per picture
  const before = game.heroStep;
  game.heroStep = (seconds) => {
    before(seconds);
    update(seconds);
  };
}
