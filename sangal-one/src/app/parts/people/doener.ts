// Inside the Haus des Döners: the room is there while the player is near, the man greets and sells (FR-133)
// Rules: src/domain/people/shop-host.ts and doener-order.ts, room: src/world/places/doener/, man: src/world/people/doener-man.ts
import type { DoenerContent } from '../../../content/schemas/doener';
import { createStrip } from '../../../domain/levels/level-map';
import { readingSeconds } from '../../../domain/phone/phone-call';
import { DoenerOrder } from '../../../domain/people/doener-order';
import { ShopHost, type HostLineKind } from '../../../domain/people/shop-host';
import { LineFrame } from '../../../shared/geometry';
import { LaughingFace } from '../../../world/people/doener-face';
import {
  addKnife,
  createDoenerMan,
  cuttingPose,
  greetingPose,
  handingPose,
  workingPose,
} from '../../../world/people/doener-man';
import { createHeldDoener } from '../../../world/people/doener-snack';
import { DOOR, FURNITURE, GUEST, HOST, ROOM, ShopPlace, SPIT } from '../../../world/places/doener/layout';
import { ShopRoom } from '../../../world/places/doener/shop-room';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';
import { parts } from '../parts';
import { glace, isSeated, takeInHand } from './glace';

interface Reach {
  /** The room is built at this distance from the door and removed at the larger one */
  build: number;
  remove: number;
  /** Size of the painted picture */
  pictureScale: number;
}
const PC: Reach = { build: 60, remove: 90, pictureScale: 1 };
/** A phone has hardly any memory left (NFR-011), so the room is only there right at the shop */
const PHONE: Reach = { build: 32, remove: 45, pictureScale: 0.5 };
/** He has more draw calls than the room, and from further away nobody sees him through the window */
const SHOW_MAN_M = 30;
const VOICE_RANGE_M = 14;
const WAVE_S = 2.2;
const HANDING_S = 1.3;
/** He hands the Döner over the counter to a guest this near */
const HANDING_REACH_M = 2.6;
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

type Man = ReturnType<typeof createMan>;

function createMan(place: ShopPlace) {
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  const face = new LaughingFace(plainFace[0]);
  const man = createDoenerMan(kit, face);
  addKnife(kit, man);
  const { x, z } = place.pointAt(HOST.along, HOST.depth);
  const spit = place.pointAt(SPIT.along, SPIT.depth);
  man.group.position.set(x, place.floor, z);
  /** From the counter to the guests */
  const toGuests = Math.atan2(-place.frame.ux, -place.frame.uz);
  const body = { group: man.group, yaw: toGuests };
  let waving = 0;
  let handing = 0;
  let time = 0;
  const pose = (isCutting: boolean) => {
    if (isCutting) return cuttingPose(time);
    if (handing > 0) return handingPose();
    return waving > 0 ? greetingPose(time) : workingPose(time);
  };
  const facing = (isInside: boolean, isCutting: boolean): number => {
    if (isCutting) return Math.atan2(spit.x - x, spit.z - z);
    return isInside ? Math.atan2(game.x - x, game.z - z) : toGuests;
  };
  return {
    face,
    say: (line: string, kind: HostLineKind): void => {
      if (kind === 'greetings' || kind === 'goodbyes') waving = WAVE_S;
      if (kind === 'handing') handing = HANDING_S;
      kit.talk(man, line, readingSeconds(line) * 1000);
      parts.voices.sayLine(line, x, z, VOICE_RANGE_M);
    },
    hide: (): void => {
      man.group.visible = false;
    },
    update: (seconds: number, isShown: boolean, isInside: boolean, isCutting: boolean): void => {
      man.group.visible = isShown;
      if (!isShown) return;
      time += seconds;
      waving = Math.max(0, waving - seconds);
      handing = Math.max(0, handing - seconds);
      kit.turnTo(body, facing(isInside, isCutting), seconds);
      kit.bend(man, pose(isCutting), seconds);
    },
  };
}

/** Question at the counter, and the Döner from the spit to the hand of the player. */
function createSale({ order: { label, kinds } }: DoenerContent, place: ShopPlace, host: ShopHost) {
  const { kit } = parts.streetPeople.streetPeople;
  const shapes = { ...kit.shapes, ball: kit.shapes.round };
  const held = createHeldDoener(
    { parts: kit.parts, shapes },
    kinds.map(({ fillings }) => fillings),
  );
  const guest = place.pointAt(GUEST.along, GUEST.depth);
  const order = new DoenerOrder();
  const choice = parts.choice.createChoice({
    label,
    isLabelShown: true,
    options: kinds.map(({ key, text }, index) => ({ id: String(index), key, text })),
    onPick: (id) => {
      choice.open = false;
      order.start(Number(id));
      host.takeOrder();
    },
  });
  return {
    order,
    /** Returns whether the player can order here now. */
    update(seconds: number, isInside: boolean): boolean {
      const distance = Math.hypot(game.x - guest.x, game.z - guest.z);
      const kind = order.update(seconds, { isInside, isInReach: distance < HANDING_REACH_M });
      if (kind !== null) {
        takeInHand(held, kind);
        host.speak('handing');
      }
      const eater = { isDriving: isSeated(), isInWater: false, distanceToCounter: distance };
      const canOrder = isInside && !order.isRunning && glace.canOrder(eater);
      choice.open = canOrder && !isAnyWindowOpen();
      return canOrder;
    },
  };
}

/** Room, face and voices are only in memory while the player is near. */
class NearShop {
  readonly #content: DoenerContent;
  readonly #place: ShopPlace;
  readonly #reach: Reach;
  #room: ShopRoom | null = null;
  /** Built at the first visit. Without the picture of his face he takes hardly any memory */
  #man: Man | null = null;

  constructor(content: DoenerContent, place: ShopPlace, reach: Reach) {
    this.#content = content;
    this.#place = place;
    this.#reach = reach;
  }

  get man(): Man | null {
    return this.#man;
  }

  update(seconds: number, distance: number): void {
    if (!this.#room && distance < this.#reach.build) this.#build();
    else if (this.#room && distance > this.#reach.remove) this.#remove();
    this.#room?.update(seconds);
  }

  #build(): void {
    this.#room = new ShopRoom(this.#content, this.#place, this.#reach.pictureScale);
    parts.renderer.S.add(this.#room.group);
    this.#man ??= createMan(this.#place);
    this.#man.face.paint();
  }

  #remove(): void {
    this.#room?.dispose();
    this.#room = null;
    this.#man?.hide();
    this.#man?.face.release();
    parts.voices.forgetLines(Object.values(this.#content.host).flat());
  }
}

export function setup(): void {
  const { doener } = content;
  const place = new ShopPlace(doener);
  openToPlayer(place, doener.name);
  const door = place.pointAt((DOOR.from + DOOR.to) / 2, 0);
  const shop = new NearShop(doener, place, parts.menuHost.hasKeyboard() ? PC : PHONE);
  const host = new ShopHost(doener.host, (line, kind) => shop.man?.say(line, kind));
  const sale = createSale(doener, place, host);

  const update = (seconds: number): void => {
    const distance = Math.hypot(game.x - door.x, game.z - door.z);
    shop.update(seconds, distance);
    const isInside = !game.drive && place.isInside(game);
    const isAtCounter = sale.update(seconds, isInside);
    shop.man?.update(seconds, distance < SHOW_MAN_M, isInside, sale.order.isCutting);
    const canSpeak = !parts.voices.isSomebodySpeaking();
    host.update(seconds, { isInside, isAtCounter, distance, canSpeak });
  };

  // Runs with the player, once per picture
  const before = game.heroStep;
  game.heroStep = (seconds) => {
    before(seconds);
    update(seconds);
  };
}
