import type { Instrument } from '../sound';

export function kick(drums: Instrument, at: number, volume: number): void {
  const drop = { glideTo: 44, glideSeconds: 0.12 };
  drums.tone({ wave: 'sine', hertz: 130, at, seconds: 0.2, volume, ...drop });
  drums.burst({ filter: 'lowpass', hertz: 1800, at, seconds: 0.012, volume: volume * 0.2 });
}

export function snare(drums: Instrument, at: number, volume: number): void {
  drums.burst({ filter: 'bandpass', hertz: 1900, resonance: 0.6, at, seconds: 0.15, volume });
  drums.tone({ wave: 'triangle', hertz: 210, glideTo: 140, at, seconds: 0.07, volume: volume * 0.6 });
}

export function hat(drums: Instrument, at: number, volume: number, seconds = 0.035): void {
  drums.burst({ filter: 'highpass', hertz: 7500, at, seconds, volume });
}

export function crash(drums: Instrument, at: number): void {
  drums.burst({ filter: 'highpass', hertz: 5500, at, seconds: 0.7, volume: 0.07 });
}
