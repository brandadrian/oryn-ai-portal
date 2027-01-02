// Something to eat or drink from a kiosk: Milchhüsli (FR-110), Kiosk Georg in St. Georgen (FR-109) and the
// stands in the parks at the station (FR-129).
// Rules: src/domain/people/glace.ts, figures: src/world/people/glace-props.ts
import { radians, standPlaces } from '../../../domain/city/stand-places';
import { isInWater } from '../../../domain/city/water';
import { COUNTER_REACH_M, Glace } from '../../../domain/people/glace';
import { readingSeconds } from '../../../domain/phone/phone-call';
import type { Point } from '../../../shared/geometry';
import { createHeldGoods, createSeller, type Good, type SellerLook } from '../../../world/people/glace-props';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';
import { parts } from '../parts';

const ACTIVE_M = 220;
/** At the Milchhüsli: from the middle of the house to the guest before the window, and to the seller behind it */
const GUEST_FRONT_M = 2.5;
const SELLER_FRONT_M = 1;
const SELLERS = {
  milk: { apron: 0x3f7a34, hair: 0x6b4330, coat: 0xf2f2ee },
  georg: { apron: 0x2f5d8a, hair: 0x2e2622, coat: 0xe8d9b8 },
  park: { apron: 0xc8505a, hair: 0x3a2a20, coat: 0xf7f2e6 },
} satisfies Record<string, SellerLook>;

/** One counter with its seller */
interface Counter {
  question: string;
  sellerLine: string;
  goods: readonly (Good & { key: string; text: string })[];
  guest: Point;
  seller: Point;
  /** Floor of the seller above the ground */
  lift: number;
  turn: number;
  look: SellerLook;
}

/** There is one hand, so there is one thing to eat at a time */
export const glace = new Glace();

const pointOf = ([x, z]: readonly [number, number]): Point => ({ x, z });

function milkHouse(): Counter {
  const { at, turn, question, sellerLine, flavours } = content.dreiweieren.kiosk;
  /** Point before the house, `along` to the side of it */
  const front = (metres: number, along: number): Point => ({
    x: at[0] + metres * Math.sin(turn) + along * Math.cos(turn),
    z: at[1] + metres * Math.cos(turn) - along * Math.sin(turn),
  });
  return {
    question,
    sellerLine,
    goods: flavours.map((flavour) => ({ ...flavour, kind: 'glace' as const })),
    guest: front(GUEST_FRONT_M, 1),
    seller: front(SELLER_FRONT_M, 1),
    lift: 0.2,
    turn,
    look: SELLERS.milk,
  };
}

function kioskGeorg(): Counter {
  const { guest, seller, ...kiosk } = content.muehlegg.kiosk;
  return { ...kiosk, guest: pointOf(guest), seller: pointOf(seller), lift: 0, look: SELLERS.georg };
}

function parkStands(): Counter[] {
  const { parks, stand } = content.stationParks;
  return parks.map(({ stand: { at, turn } }) => ({
    ...stand,
    ...standPlaces(at, radians(turn)),
    lift: 0,
    turn: radians(turn),
    look: SELLERS.park,
  }));
}

function isInPond(x: number, z: number): boolean {
  const tile = parts.districts.districts.tileAt(x, z);
  return !parts.water.isOnDeck(x, z) && (tile?.water?.some((area) => isInWater(area, x, z)) ?? false);
}

const distanceTo = ({ x, z }: Point): number => Math.hypot(game.x - x, game.z - z);

type Held = ReturnType<typeof createHeldGoods>;

/** Seller and question of a counter. Returns its step; `first` is the place of its goods among all */
function openCounter(counter: Counter, held: Held, first: number): () => void {
  const { question, sellerLine, goods, guest, seller: place, lift, turn, look } = counter;
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  const shapes = { ...kit.shapes, ball: kit.shapes.round };
  const seller = createSeller({ body: kit.body, face: plainFace, shapes }, look);
  seller.group.rotation.y = turn;
  const choice = parts.choice.createChoice({
    label: question,
    options: goods.map(({ key, text }, index) => ({ id: String(index), key, text })),
    onPick: (id) => {
      choice.open = false;
      glace.take();
      held.show(first + Number(id));
      kit.talk(seller, sellerLine, readingSeconds(sellerLine) * 1000);
    },
  });
  return () => {
    const distance = distanceTo(guest);
    seller.group.visible = distance < ACTIVE_M;
    if (seller.group.visible)
      seller.group.position.set(place.x, game.ground(place.x, place.z) + lift, place.z);
    const isInside = distance > COUNTER_REACH_M && isInPond(game.x, game.z);
    const eater = { isDriving: isSeated(), isInWater: isInside, distanceToCounter: distance };
    choice.open = !isAnyWindowOpen() && glace.canOrder(eater);
  };
}

/** In a vehicle both hands are needed, in the funicular they are not seen */
const isSeated = (): boolean => game.drive || parts.funicular.riding;

/** The arm with the thing in the hand, now and then it goes to the mouth */
function raiseArm(held: Held): void {
  const arm = parts.people.hero.limbs[1]?.arm;
  if (!arm || glace.secondsLeft <= 0) {
    held.group.visible = false;
    return;
  }
  if (held.group.parent !== arm) arm.add(held.group);
  arm.rotation.x = -1.2 - 0.6 * Math.max(0, Math.sin(glace.secondsLeft * 1.6) - 0.4);
}

export function setup(): void {
  const { kit } = parts.streetPeople.streetPeople;
  const counters = [milkHouse(), kioskGeorg(), ...parkStands()];
  const held = createHeldGoods(
    { parts: kit.parts, shapes: { ...kit.shapes, ball: kit.shapes.round } },
    counters.flatMap(({ goods }) => goods),
  );
  let first = 0;
  const steps = counters.map((counter) => {
    const step = openCounter(counter, held, first);
    first += counter.goods.length;
    return step;
  });

  // Runs with the player, once per picture
  const before = game.heroStep;
  game.heroStep = (seconds) => {
    before(seconds);
    const isAtCounter = counters.some(({ guest }) => distanceTo(guest) <= COUNTER_REACH_M);
    glace.update(seconds, { isDriving: isSeated(), isInWater: !isAtCounter && isInPond(game.x, game.z) });
    raiseArm(held);
    for (const step of steps) step();
  };
}
