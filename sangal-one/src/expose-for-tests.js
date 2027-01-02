// Test builds only: the names of all modules as global variables, so that the browser tests can read and change the game
import * as THREE from 'three';
import { game } from './legacy/core/state.js';
import * as loaded from './legacy/core/loaded-data.js';
import { allModules } from './legacy/setup-all.js';

export function exposeForTests() {
  window.THREE = window.T = THREE;
  for (const name of Object.keys(game)) {
    Object.defineProperty(window, name, {
      get: () => game[name],
      set(value) {
        game[name] = value;
      },
    });
  }
  for (const module of [...allModules, loaded]) {
    for (const name of Object.keys(module)) {
      if (name !== 'setup')
        Object.defineProperty(window, name, { configurable: true, get: () => module[name] });
    }
  }
}
