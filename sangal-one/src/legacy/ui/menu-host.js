// SANGAL ONE · What every window above the game needs from the former scripts
import { game } from '../core/state.js';

export const hasKeyboard = () => !document.documentElement.classList.contains('touch');
export const largeMap = () => document.getElementById('big');
export const isMapOpen = () => !largeMap().hidden;
export const menuHost = {
  coverGame() {
    largeMap().hidden = true;
    game.keys = {};
  },
  releaseKeys() {
    game.keys = {};
  },
};
