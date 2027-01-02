// A Glace at the Milchhüsli (FR-110). Rules: src/domain/people/glace.ts, figures: src/world/people/glace-props.ts
import { isInWater } from '../../../domain/city/water';
import { COUNTER_REACH_M, Glace } from '../../../domain/people/glace';
import { readingSeconds } from '../../../domain/phone/phone-call';
import { createGlace, createSeller } from '../../../world/people/glace-props';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';
import { parts } from '../parts';

const ACTIVE_M = 220;
/** From the middle of the house to the guest in front of the window, and to the seller behind it */
const GUEST_FRONT_M = 2.5;
const SELLER_FRONT_M = 1;

export const glace = new Glace();

/** Point before the house, and `along` to the side of it */
function front(metres: number, along: number): { x: number; z: number } {
  const { at, turn } = content.dreiweieren.kiosk;
  return {
    x: at[0] + metres * Math.sin(turn) + along * Math.cos(turn),
    z: at[1] + metres * Math.cos(turn) - along * Math.sin(turn),
  };
}

function isInPond(x: number, z: number): boolean {
  const tile = parts.districts.districts.tileAt(x, z);
  return !parts.water.isOnDeck(x, z) && (tile?.water?.some((area) => isInWater(area, x, z)) ?? false);
}

export function setup(): void {
  const { kiosk } = content.dreiweieren;
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  const counter = front(GUEST_FRONT_M, 1);
  const place = front(SELLER_FRONT_M, 1);
  const seller = createSeller({
    body: kit.body,
    face: plainFace,
    shapes: { ...kit.shapes, ball: kit.shapes.round },
  });
  seller.group.rotation.y = kiosk.turn;
  const prop = createGlace(
    { parts: kit.parts, shapes: { ...kit.shapes, ball: kit.shapes.round } },
    kiosk.flavours.map(({ color }) => color),
  );

  const question = parts.choice.createChoice({
    label: kiosk.question,
    options: kiosk.flavours.map(({ key, text }, index) => ({ id: String(index), key, text })),
    onPick: (id) => {
      question.open = false;
      glace.take();
      prop.show(Number(id));
      kit.talk(seller, kiosk.sellerLine, readingSeconds(kiosk.sellerLine) * 1000);
    },
  });

  const update = (seconds: number): void => {
    const distance = Math.hypot(game.x - counter.x, game.z - counter.z);
    seller.group.visible = distance < ACTIVE_M;
    if (seller.group.visible)
      seller.group.position.set(place.x, game.ground(place.x, place.z) + 0.2, place.z);
    const eater = {
      isDriving: game.drive,
      isInWater: distance > COUNTER_REACH_M && isInPond(game.x, game.z),
    };
    glace.update(seconds, eater);
    const arm = parts.people.hero.limbs[1]?.arm;
    if (arm && glace.secondsLeft > 0) {
      if (prop.group.parent !== arm) arm.add(prop.group);
      arm.rotation.x = -1.2 - 0.6 * Math.max(0, Math.sin(glace.secondsLeft * 1.6) - 0.4);
    } else prop.group.visible = false;
    question.open = !isAnyWindowOpen() && glace.canOrder({ ...eater, distanceToCounter: distance });
  };

  // Runs with the player, once per picture
  const before = game.heroStep;
  game.heroStep = (seconds) => {
    before(seconds);
    update(seconds);
  };
}
