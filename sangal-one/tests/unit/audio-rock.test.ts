import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/sounds.json';
import { sounds } from '../../src/content/schemas/sounds';
import { Programme } from '../../src/domain/audio/programme';
import { createRandom, createRecorder } from './audio-recorder';

describe('band of the Grabenhalle (FR-115)', () => {
  it('plays drums and guitar', () => {
    const band = sounds.parse(content).music.find(({ name }) => name === 'Grabenhalle')?.station;
    if (!band || typeof band === 'number') throw new Error('the Grabenhalle has no own band');
    const dry = createRecorder();
    const programme = new Programme(band, { dry, echo: createRecorder() }, 0, createRandom(1));
    for (let now = 0; now < 8; now += 0.07) programme.playAhead(now, 0.3);
    expect(band.style).toBe('rock');
    expect(dry.bursts.length).toBeGreaterThan(20);
    expect(dry.tones.length).toBeGreaterThan(100);
  });
});
