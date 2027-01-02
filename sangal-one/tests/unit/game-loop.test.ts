import { describe, expect, it, vi } from 'vitest';
import { GameLoop } from '../../src/app/loop/game-loop';
import {
  describeExploring,
  describeTour,
  nameOfPlayerPlace,
  nextStopOf,
  type TourStop,
} from '../../src/app/loop/status-line';
import { steerWalker, walkOn } from '../../src/app/loop/walking';
import { pickLevel } from '../../src/app/quality/levels';
import { PixelControl, type PixelStep } from '../../src/app/quality/pixel-control';
import { ShadowTimer } from '../../src/app/quality/shadow-timer';

describe('game loop', () => {
  function createLoop() {
    const state = { isPaused: false, isMapOpen: false, isDue: true };
    const parts = {
      isDue: () => state.isDue,
      isPaused: () => state.isPaused,
      isMapOpen: () => state.isMapOpen,
      measure: vi.fn(),
      advance: vi.fn(),
      draw: vi.fn(),
    };
    return { state, parts, loop: new GameLoop(parts, 1000) };
  }

  it('moves by the time since the last picture, but never far', () => {
    const { parts, loop } = createLoop();
    loop.step(1020);
    expect(parts.advance).toHaveBeenLastCalledWith(0.02, 1020);
    loop.step(5000);
    expect(parts.measure).toHaveBeenLastCalledWith(3980);
    expect(parts.advance).toHaveBeenLastCalledWith(0.08, 5000);
  });

  it('lets a refresh pass and moves by the whole time with the next picture', () => {
    const { state, parts, loop } = createLoop();
    state.isDue = false;
    loop.tick(1016);
    expect(parts.advance).not.toHaveBeenCalled();
    state.isDue = true;
    loop.tick(1032);
    expect(parts.advance).toHaveBeenLastCalledWith(0.032, 1032);
  });

  it('stands still while a window or the map is open', () => {
    const { state, parts, loop } = createLoop();
    state.isPaused = true;
    loop.step(3000);
    expect(parts.advance).not.toHaveBeenCalled();
    Object.assign(state, { isPaused: false, isMapOpen: true });
    loop.step(3016);
    expect(parts.advance).toHaveBeenLastCalledWith(0, 3016);
    expect(parts.draw).not.toHaveBeenCalled();
    expect(parts.measure).not.toHaveBeenCalled();
  });
});

describe('walking', () => {
  const INPUT = { move: 1, turn: 0, look: 0, isRunning: false, stick: [0, 0] as const };
  const createWalker = () => ({ x: 0, z: 0, a: 0, v: 0, pitch: 0 });

  it('goes forward, and with the joystick to its side', () => {
    const walker = createWalker();
    expect(steerWalker(walker, INPUT, 0.1)).toBe(0);
    walkOn(walker, 0, 0.1, [], () => false);
    expect(walker.z).toBeCloseTo(-0.36);
    const side = steerWalker(walker, { ...INPUT, stick: [1, 0] }, 0.1);
    expect(side).toBeCloseTo(Math.PI / 2);
    expect(walker.v).toBeCloseTo(3.6);
  });

  it('slides along a wall and stops in front of people', () => {
    const walker = { ...createWalker(), a: Math.PI / 4, v: 5 };
    walkOn(walker, 0, 0.1, [], (x) => x > 0);
    expect(walker.x).toBe(0);
    expect(walker.z).toBeLessThan(-0.3);
    const { z } = walker;
    walkOn(walker, 0, 0.1, [{ x: 0.5, z: z - 0.5 }], () => false);
    expect(walker).toMatchObject({ x: 0, z });
  });
});

describe('status line', () => {
  const STOPS: TourStop[] = [
    [0, 0, 'Bohl'],
    [30, 0, 'Vadian'],
  ];
  const streets = [[[[10, 10]], 'Gasse']] as const;

  it('prefers the abbey, then a stop, then the nearest street', () => {
    const nameAt = (x: number, z: number) => nameOfPlayerPlace({ x, z }, streets, STOPS, () => 'Quartier');
    expect(nameAt(0, 100)).toBe('Klosterplatz');
    expect(nameAt(25, 0)).toBe('Vadian');
    expect(nameAt(60, 0)).toBe('Gasse');
    expect(nameAt(200, 0)).toBe('Quartier');
  });

  it('describes the tour and exploring', () => {
    expect(nextStopOf(STOPS, 0, { x: 5, z: 0 })).toBe(1);
    expect(nextStopOf(STOPS, 1, { x: 5, z: 0 })).toBe(1);
    expect(describeTour('Gasse', null, STOPS, 1, { x: 5, z: 0 })).toEqual({
      place: 'Gasse  ·  Zu Fuss',
      count: 'ALTSTADTTOUR   1 / 2',
      message: 'Vadian · 25 m',
    });
    expect(describeTour('Gasse', -10, STOPS, 2, { x: 0, z: 0 }).message).toBe('Tour geschafft');
    expect(describeExploring('Gasse', -10)).toMatchObject({ place: '36 km/h', message: 'Gasse' });
  });
});

describe('quality', () => {
  const STEPS: PixelStep[] = [
    [1.5, 1],
    [1.25, 1],
    [1, 0.8],
  ];
  const runFrames = (control: PixelControl, ms: number, count: number) => {
    for (let i = 0; i < count; i++) control.measure(ms);
  };

  it('starts low on a phone, unless somebody wishes something else', () => {
    expect(pickLevel(null, true)).toBe('niedrig');
    expect(pickLevel('toString', false)).toBe('gut');
    expect(pickLevel('mittel', true)).toBe('mittel');
  });

  it('draws fewer pixels while the device is too slow', () => {
    const apply = vi.fn();
    const control = new PixelControl(STEPS, 0, apply);
    runFrames(control, 40, 89);
    runFrames(control, 500, 1);
    runFrames(control, 40, 190);
    expect(apply).toHaveBeenCalledExactlyOnceWith([1.25, 1]);
  });

  it('returns to the best picture if nothing helps', () => {
    const control = new PixelControl(STEPS, 0, vi.fn());
    runFrames(control, 33, 90 + 500);
    expect(control.index).toBe(0);
    runFrames(control, 33, 1000);
    expect(control.index).toBe(0);
  });

  it('gets better again after a calm time, but never to a step that was too slow', () => {
    const control = new PixelControl(STEPS, 2, vi.fn());
    runFrames(control, 16, 90 + 1300);
    expect(control.index).toBe(1);
    runFrames(control, 30, 200);
    expect(control.index).toBe(2);
    runFrames(control, 16, 5000);
    expect(control.index).toBe(2);
  });

  it('draws shadows again only after a pause', () => {
    const timer = new ShadowTimer(600);
    const shadows = { needsUpdate: true };
    timer.update(shadows, 0);
    expect(shadows.needsUpdate).toBe(true);
    timer.update(shadows, 100);
    expect(shadows.needsUpdate).toBe(false);
    timer.update(shadows, 700);
    expect(shadows.needsUpdate).toBe(true);
  });
});
