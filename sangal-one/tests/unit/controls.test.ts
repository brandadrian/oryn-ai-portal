import { describe, expect, it } from 'vitest';
import { deflectionAt, isRunning, steeringKeys, walkingDirection } from '../../src/domain/controls/joystick';
import { lookPitch, lookTurn, viewTowards } from '../../src/domain/controls/looking';
import { tourStop } from '../../src/domain/controls/tour-keys';
import { startCameraFor } from '../../src/ui/start/start-camera';

const STICK = { left: 100, top: 200, radius: 50 };

describe('joystick', () => {
  it.each([
    [{ x: 150, y: 250 }, [0, 0]],
    [{ x: 200, y: 250 }, [1, 0]],
    [{ x: 125, y: 225 }, [-0.5, -0.5]],
    [{ x: 150, y: 200 }, [0, -1]],
    [{ x: 100, y: 250 }, [-1, 0]],
    [{ x: 175, y: 250 }, [0.5, 0]],
    [{ x: 150, y: 275 }, [0, 0.5]],
    [{ x: 125, y: 275 }, [-0.5, 0.5]],
  ])('the thumb at %o deflects it by %j', (pointer, expected) => {
    expect(deflectionAt(pointer, STICK)).toEqual(expected);
  });

  it('never deflects further than its edge', () => {
    const [right, down] = deflectionAt({ x: 450, y: 650 }, STICK);
    expect(Math.hypot(right, down)).toBeCloseTo(1);
    expect(down / right).toBeCloseTo(4 / 3);
  });

  it.each([
    ['walks when pulled a little', [0, -0.5], false, false],
    ['walks just before the edge', [0, -0.9], false, false],
    ['runs at the edge in every direction', [0.6, 0.8], false, true],
    ['goes on running a little further in', [0, -0.9], true, true],
    ['walks again in the middle', [0, -0.7], true, false],
    ['stands still when let go', [0, 0], true, false],
  ] as const)('%s', (_, deflection, ranBefore, expected) => {
    expect(isRunning(deflection, ranBefore)).toBe(expected);
  });

  it('ignores a trembling thumb while walking', () => {
    expect(walkingDirection([0.1, 0.09])).toEqual([0, 0]);
    expect(walkingDirection([0.1, 0.1])).toEqual([0.1, 0.1]);
  });

  it.each([
    [[0, 0], []],
    [[0, -1], ['KeyW']],
    [[0.32, 0], []],
    [[-0.32, -0.32], []],
    [[0.33, 0], ['KeyD']],
    [[0, -0.33], ['KeyW']],
    [
      [-1, 1],
      ['KeyS', 'KeyA'],
    ],
    [
      [1, -1],
      ['KeyW', 'KeyD'],
    ],
    [
      [0.7, 0.7],
      ['KeyS', 'KeyD'],
    ],
  ] as const)('deflected by %j it holds %j', (deflection, expected) => {
    const held = steeringKeys(deflection).filter(([, isDown]) => isDown);
    expect(held.map(([code]) => code)).toEqual(expected);
  });
});

describe('looking around', () => {
  it('turns with the mouse', () => {
    expect(lookTurn(50)).toBeCloseTo(0.2);
    expect(lookPitch(0.065, 20)).toBeCloseTo(-0.015);
  });

  it('stops before the view turns over', () => {
    expect(lookPitch(0, 1000)).toBe(-1);
    expect(lookPitch(0, -1000)).toBe(1.45);
  });

  it.each([
    ['north', { x: 0, z: -5 }, 0],
    ['east', { x: 5, z: 0 }, Math.PI / 2],
    ['west', { x: -5, z: 0 }, -Math.PI / 2],
  ])('looks to the %s', (_, target, angle) => {
    expect(viewTowards({ x: 0, z: 0 }, target)).toBeCloseTo(angle);
  });
});

describe('tourStop', () => {
  it.each([
    ['Digit1', 0],
    ['Digit0', 9],
    ['Digit9', 8],
    ['Digit2', 1],
    ['Digit5', 4],
    ['Key1', null],
    ['Digit10', null],
    ['KeyE', null],
  ])('%s', (code, expected) => {
    expect(tourStop(code)).toBe(expected);
  });
});

describe('camera on the start screen', () => {
  const player = { x: 10, z: 20, angle: 0 };

  it('stands in front of the player, who looks at it', () => {
    const camera = startCameraFor(player, { width: 1280, height: 720 }, 0);
    expect(camera).toMatchObject({ x: 10, z: 22.55, pitch: -0.06 });
    expect(camera.yaw).toBeCloseTo(0.3086);
  });

  it('shows the player above the panel on an upright phone', () => {
    expect(startCameraFor(player, { width: 393, height: 659 }, 0)).toMatchObject({ z: 23.3, pitch: -0.36 });
  });
});
