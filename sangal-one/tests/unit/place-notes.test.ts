import { describe, expect, it } from 'vitest';
import { PlaceNotes } from '../../src/domain/map/place-notes';

const GATE = { name: 'Karlstor', text: 'Ein Tor', x: 0, z: 0 };
const CHAPEL = { name: 'Galluskapelle', text: 'Eine Kapelle', x: 50, z: 0 };

describe('PlaceNotes', () => {
  it('shows the nearest place within 38 m', () => {
    const notes = new PlaceNotes([GATE, CHAPEL]);
    expect(notes.next({ x: -39, z: 0 }, 0)).toBeNull();
    expect(notes.next({ x: 30, z: 0 }, 0)).toBe(CHAPEL);
  });

  it('waits before the next text and does not repeat one for four minutes', () => {
    const notes = new PlaceNotes([GATE, CHAPEL]);
    const between = { x: 20, z: 0 };
    expect(notes.next(between, 100)).toBe(GATE);
    expect(notes.next(between, 114)).toBeNull();
    expect(notes.next(between, 115)).toBe(CHAPEL);
    expect(notes.next(between, 339)).toBeNull();
    expect(notes.next(between, 340)).toBe(GATE);
  });

  it('ends after eleven seconds or when the player has gone on', () => {
    const notes = new PlaceNotes([GATE]);
    notes.next({ x: 0, z: 0 }, 100);
    expect(notes.isOver({ x: 0, z: 0 }, 111)).toBe(false);
    expect(notes.isOver({ x: 0, z: 0 }, 111.1)).toBe(true);
    expect(notes.isOver({ x: 96, z: 0 }, 105)).toBe(true);
  });
});
