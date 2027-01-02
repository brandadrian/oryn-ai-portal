// Test builds only: the names of all parts as global variables, so that the browser tests can read and change the game
import * as THREE from 'three';
import * as loaded from './app/parts/core/loaded-data';
import { parts } from './app/parts/parts';
import { game } from './app/parts/core/state';
import { liveBoards } from './world/transit/live-board';

const offer = (source: object, change?: (name: string, value: unknown) => void): void => {
  for (const name of Object.keys(source)) {
    if (name === 'setup') continue;
    Object.defineProperty(window, name, {
      configurable: true,
      get: () => Reflect.get(source, name) as unknown,
      ...(change && {
        set: (value: unknown) => {
          change(name, value);
        },
      }),
    });
  }
};

export function exposeForTests(): void {
  Object.assign(window, { THREE, T: THREE, liveBoards });
  offer(game, (name, value) => {
    Reflect.set(game, name, value);
  });
  for (const part of Object.values(parts as unknown as Record<string, object>)) offer(part);
  offer(loaded);
}
