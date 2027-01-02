/** Rules of the recorded ambient sounds: what is how loud. No browser, so that it can be tested. */
import type { Point } from '../../shared/geometry';
import { distanceBetween } from '../../shared/geometry';
import { nearness } from './loudness';
import type { Random } from './sound';

export type Place = readonly [x: number, z: number];

/** 1 at the closest of the places, 0 beyond the range. */
export const placeLevel = (listener: Point, places: readonly Place[], range: number): number =>
  places.reduce((best, [x, z]) => Math.max(best, nearness(distanceBetween({ x, z }, listener), range)), 0);

export interface EngineBands {
  idle: number;
  slow: number;
  fast: number;
  /** Playback rate of the driving loops */
  rate: number;
}

/** Below this share of the top speed the slow loop leads, above it the fast one. */
const SLOW_UNTIL = 0.45;
const STANDING = 0.4;
const ROLLING = 2.5;

const between = (value: number, from: number, to: number): number =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

/** Cross-fade of idle, slow and fast by speed. The three shares always add up to 1. */
export function engineBands(speed: number, topSpeed: number): EngineBands {
  const pace = Math.abs(speed);
  const moving = between(pace, STANDING, ROLLING);
  const share = Math.min(1, pace / topSpeed);
  const quick = between(share, SLOW_UNTIL - 0.15, SLOW_UNTIL + 0.15);
  return { idle: 1 - moving, slow: moving * (1 - quick), fast: moving * quick, rate: 0.85 + share * 0.35 };
}

/** This many people close by make the murmur as loud as it gets */
const FULL_CROWD = 15;
export const MURMUR_RANGE = 20;

/** Murmur grows with the number of figures, without figures there is none. Within half the range each counts fully. */
export const murmurLevel = (listener: Point, people: Iterable<Point>): number => {
  let count = 0;
  for (const person of people)
    count += Math.min(1, Math.max(0, 2 * (1 - distanceBetween(person, listener) / MURMUR_RANGE)));
  // The root makes a few people audible, many are still louder
  return Math.min(1, Math.sqrt(count / FULL_CROWD));
};

/** What is left of voices and glasses when nobody is around */
const EMPTY_SHARE = 0.05;
/** Share of the way to the new level per update, so nothing jumps */
const CROWD_EASE = 0.15;

/** The sounds of people follow the people around, softly: `crowd` so far, `now` from `murmurLevel`. */
export const easedCrowd = (crowd: number, now: number): number => crowd + (now - crowd) * CROWD_EASE;

export const peopleShare = (crowd: number): number => EMPTY_SHARE + (1 - EMPTY_SHARE) * crowd;

const STEPS_RANGE = 15;
const STEPS_FROM = 5;

/** Seconds until the next step of a crowd, shorter with more walkers; null if there are too few. */
export const crowdStepPause = (listener: Point, walkers: Iterable<Point>): number | null => {
  let count = 0;
  for (const walker of walkers) if (distanceBetween(walker, listener) < STEPS_RANGE) count++;
  return count < STEPS_FROM ? null : Math.max(0.12, 1.6 / count);
};

export type Ground = 'paving' | 'gravel' | 'grass';

/** How much a place echoes: in an underpass a lot, between close walls a little. */
export function echoAmount(isBelow: boolean, wallsAround: number): number {
  if (isBelow) return 0.45;
  return wallsAround >= 2 ? 0.16 : 0;
}

export interface LoopPart {
  offset: number;
  seconds: number;
}

/** The next part of a loop: a random piece, so that no repetition is heard. */
export function loopPart(length: number, fade: number, random: Random): LoopPart {
  const seconds = Math.max(fade * 2.5, length * (0.45 + random() * 0.4));
  const used = Math.min(seconds, length);
  return { offset: random() * (length - used), seconds: used };
}

export interface Held {
  name: string;
  bytes: number;
  /** When it was heard last */
  used: number;
}

/** Which recordings to drop so that all stay within the budget: the longest unheard first. */
export function toDrop(held: readonly Held[], budget: number, now: number): string[] {
  let total = held.reduce((sum, { bytes }) => sum + bytes, 0);
  const dropped: string[] = [];
  for (const { name, bytes, used } of [...held].sort((first, second) => first.used - second.used)) {
    if (total <= budget || used >= now) break;
    dropped.push(name);
    total -= bytes;
  }
  return dropped;
}
