import { describe, expect, it } from 'vitest';
import controls from '../../src/content/2027/controls.json' with { type: 'json' };

const keyboard = controls.keyboard.flatMap((group) => group.entries);

describe('overview of the keys', () => {
  it('names only W A S D for walking and driving', () => {
    const moving = keyboard.filter((entry) => entry.key === 'W A S D');
    expect(moving).not.toHaveLength(0);
    expect(moving.map((entry) => entry.effect).join()).not.toContain('Pfeil');
  });

  it('names arrow up and C for the phone', () => {
    expect(keyboard.find((entry) => entry.effect.startsWith('Telefon'))?.key).toBe('↑ oder C');
  });
});
