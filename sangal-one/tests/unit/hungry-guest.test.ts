import { describe, expect, test } from 'vitest';
import mustard from '../../src/content/2027/mustard.json';
import { HungryGuest, type GuestView } from '../../src/domain/people/hungry-guest';

const STEP = 0.1;
const { lines } = mustard.guest;

const view = (over: Partial<GuestView> = {}): GuestView => ({
  distance: 8,
  isDriving: false,
  isSellerThere: true,
  isSellerTalking: false,
  ...over,
});

function createGuest() {
  let clock = 0;
  const said: { at: number; speaker: string; text: string }[] = [];
  const guest = new HungryGuest({
    lines,
    say: (speaker, text) => {
      said.push({ at: clock, speaker, text });
      return 3;
    },
    random: () => 0,
  });
  const run = (seconds: number, over: Partial<GuestView> = {}) => {
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      clock += STEP;
      guest.update(view(over), STEP);
    }
  };
  const texts = () => said.map(({ text }) => text);
  return { guest, said, texts, run };
}

describe('Walti at the bratwurst stand', () => {
  test('asks within 10 m, Trudi answers after two seconds and he agrees', () => {
    const { guest, said, texts, run } = createGuest();
    run(1, { distance: 11 });
    expect(texts()).toEqual([]);
    run(8);
    expect(texts()).toEqual([lines.call, lines.reply, lines.agree]);
    expect(said.map(({ speaker }) => speaker)).toEqual(['guest', 'seller', 'guest']);
    const [call, reply, agree] = said.map(({ at }) => at);
    expect((reply ?? 0) - (call ?? 0)).toBeCloseTo(2, 0);
    expect((agree ?? 0) - (reply ?? 0)).toBeGreaterThan(2.9);
    expect(guest.isTalking).toBe(false);
  });

  test('says another line at most every 20 seconds while the player stays', () => {
    const { texts, run } = createGuest();
    run(25);
    expect(texts()).toHaveLength(3);
    run(10);
    expect(texts().slice(3)).toEqual([lines.waiting[0]]);
  });

  test('asks again only after the player was more than 30 m away', () => {
    const { texts, run } = createGuest();
    const calls = () => texts().filter((text) => text === lines.call).length;
    run(8);
    run(1, { distance: 20 });
    run(8);
    expect(calls()).toBe(1);
    run(1, { distance: 31 });
    run(1);
    expect(calls()).toBe(2);
  });

  test('gets no answer without Trudi', () => {
    const { texts, run } = createGuest();
    run(8, { isSellerThere: false });
    expect(texts()).toEqual([lines.call]);
  });

  test('waits while Trudi talks and ignores drivers', () => {
    const { texts, run } = createGuest();
    run(3, { isSellerTalking: true });
    run(3, { isDriving: true });
    expect(texts()).toEqual([]);
  });
});
