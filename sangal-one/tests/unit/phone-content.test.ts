import { describe, expect, it } from 'vitest';
import phoneContent from '../../src/content/2027/phone.json';
import voices from '../../src/content/2027/voices.json';
import type { PhoneContent } from '../../src/content/schemas/phone';

const phone = phoneContent as PhoneContent;
const spokenLines = phone.contacts.flatMap(({ greeting, replies, alreadyHere, busy, visit }) => [
  greeting,
  alreadyHere,
  busy,
  ...[visit, ...replies.flatMap((reply) => reply.visit ?? [])].flatMap(({ arrival, farewell, chat }) => [
    arrival,
    farewell,
    ...chat,
  ]),
  ...replies.map((reply) => reply.answer),
]);

describe('phone content', () => {
  it.each(spokenLines)('has a voice for «%s»', (line) => {
    expect(Object.keys(voices)).toContain(line);
  });

  it.each(phone.contacts)('$name can be asked to come', ({ replies }) => {
    expect(replies.some((reply) => reply.comes)).toBe(true);
  });

  it('marks real people as a parody', () => {
    expect(phone.contacts.find(({ name }) => name === 'Beat Breu')?.role).toContain('Parodie');
  });
});
