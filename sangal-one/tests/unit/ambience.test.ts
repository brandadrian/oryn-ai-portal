import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import sounds from '../../src/content/2027/sounds.json';
import {
  echoAmount,
  engineBands,
  loopPart,
  murmurLevel,
  crowdStepPause,
  easedCrowd,
  peopleShare,
  placeLevel,
  toDrop,
} from '../../src/domain/audio/ambience';
import { hertzOf, organLevel, PRELUDE_BARS } from '../../src/domain/audio/organ-piece';

describe('recorded ambient sounds', () => {
  it('has every file that an entry names, together at most 6 MB (FR-094)', () => {
    const names = [...new Set(Object.values(sounds.recordings).flatMap(({ files }) => files))];
    for (const name of names) expect(existsSync(`public/${sounds.folder}${name}.mp3`), name).toBe(true);
    const folder = `public/${sounds.folder}`;
    const bytes = readdirSync(folder).reduce((sum, file) => sum + statSync(folder + file).size, 0);
    expect(bytes).toBeLessThan(6_000_000);
    expect(readdirSync(folder)).toHaveLength(names.length);
  });

  it('gets quieter with distance and is silent out of range', () => {
    const places = [[0, 0]] as const;
    expect(placeLevel({ x: 0, z: 0 }, places, 10)).toBe(1);
    expect(placeLevel({ x: 5, z: 0 }, places, 10)).toBeLessThan(0.5);
    expect(placeLevel({ x: 11, z: 0 }, places, 10)).toBe(0);
  });

  it('cross-fades idle, slow and fast without a jump', () => {
    let before = engineBands(0, 20);
    expect(before.idle).toBe(1);
    for (let speed = 0; speed <= 20; speed += 0.1) {
      const now = engineBands(speed, 20);
      expect(now.idle + now.slow + now.fast).toBeCloseTo(1);
      expect(Math.abs(now.fast - before.fast)).toBeLessThan(0.05);
      expect(Math.abs(now.slow - before.slow)).toBeLessThan(0.08);
      before = now;
    }
    expect(before.fast).toBe(1);
  });

  it('takes a random part that fits into the recording', () => {
    for (const random of [0, 0.3, 0.999]) {
      const { offset, seconds } = loopPart(8, 1.2, () => random);
      expect(offset).toBeGreaterThanOrEqual(0);
      expect(offset + seconds).toBeLessThanOrEqual(8);
    }
    expect(loopPart(20, 1.2, () => 0).offset).not.toBe(loopPart(20, 1.2, () => 0.9).offset);
  });

  it('echoes below ground and between walls, not in the open', () => {
    expect(echoAmount(false, 0)).toBe(0);
    expect(echoAmount(false, 2)).toBeGreaterThan(0);
    expect(echoAmount(true, 0)).toBeGreaterThan(echoAmount(false, 4));
  });

  it('frees what was not heard for longest, never what is heard now', () => {
    const held = [
      { name: 'old', bytes: 30, used: 1 },
      { name: 'newer', bytes: 30, used: 2 },
      { name: 'now', bytes: 30, used: 3 },
    ];
    expect(toDrop(held, 100, 3)).toEqual([]);
    expect(toDrop(held, 70, 3)).toEqual(['old']);
    expect(toDrop(held, 0, 3)).toEqual(['old', 'newer']);
  });
});

describe('murmur and organ (FR-108)', () => {
  it('murmurs only where figures are, more with more of them (FR-108)', () => {
    const me = { x: 0, z: 0 };
    expect(murmurLevel(me, [])).toBe(0);
    expect(murmurLevel(me, [{ x: 40, z: 0 }])).toBe(0);
    const one = murmurLevel(me, [{ x: 2, z: 0 }]);
    expect(one).toBeGreaterThan(0);
    expect(murmurLevel(me, Array(3).fill({ x: 2, z: 0 }))).toBeGreaterThan(one);
    expect(murmurLevel(me, Array(30).fill({ x: 1, z: 0 }))).toBe(1);
    expect(murmurLevel(me, Array(15).fill({ x: 9, z: 0 }))).toBe(1);
  });

  it('is clearly heard when walking past St. Laurenzen, not far away (FR-108)', () => {
    const organ = { place: [17, -2], portal: [-2, 8], range: 70 } as const;
    expect(organLevel(organ, { x: -2, z: 8 }).level).toBe(1);
    expect(organLevel(organ, { x: 17, z: -22 }).level).toBeGreaterThan(0.4);
    expect(organLevel(organ, { x: 100, z: -2 }).level).toBe(0);
  });

  it('is nearly silent without people and changes softly (FR-108)', () => {
    expect(peopleShare(0)).toBeLessThan(0.1);
    expect(peopleShare(1)).toBe(1);
    const first = easedCrowd(0, 1);
    expect(first).toBeLessThan(0.3);
    expect(easedCrowd(first, 1)).toBeGreaterThan(first);
  });

  it('has steps only with 5 walkers or more, faster with more (FR-108)', () => {
    const me = { x: 0, z: 0 };
    expect(crowdStepPause(me, Array(4).fill(me))).toBeNull();
    expect(crowdStepPause(me, Array(9).fill({ x: 30, z: 0 }))).toBeNull();
    const five = crowdStepPause(me, Array(5).fill(me)) ?? 0;
    expect(five).toBeGreaterThan(crowdStepPause(me, Array(10).fill(me)) ?? 0);
  });

  it('plays the organ piece within the range of a keyboard (FR-108)', () => {
    expect(hertzOf(69)).toBe(440);
    for (const bar of PRELUDE_BARS)
      expect([...bar]).toEqual([...bar].sort((first, second) => first - second));
  });
});
