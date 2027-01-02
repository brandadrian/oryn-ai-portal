import { describe, expect, it } from 'vitest';
import type { Contact } from '../../src/content/schemas/phone';
import { PhoneCall, readingSeconds, type Obstacle } from '../../src/domain/phone/phone-call';

const NO_SIGNAL = 'No signal';
const contact: Contact = {
  id: 'pipo',
  name: 'Somebody',
  role: 'tester',
  portrait: {
    background: '#000000',
    skin: '#000000',
    hair: '#000000',
    top: '#000000',
    hat: 'none',
    hatColor: '#000000',
    glasses: false,
  },
  greeting: 'Hello',
  replies: [
    { say: 'Come here', answer: 'Yes', comes: true },
    { say: 'Stay there', answer: 'Fine', comes: false },
  ],
  alreadyHere: 'I am here',
  busy: 'Not now',
  visit: { arrival: 'Hi', chat: ['So'], farewell: 'Bye', staySeconds: 10, speed: 3, stopDistance: 2 },
};

const startCall = (obstacle: Obstacle = 'free') => new PhoneCall(contact, obstacle, NO_SIGNAL);

function pass(call: PhoneCall, seconds: number): void {
  for (let i = 0; i < seconds * 10; i++) call.update(0.1);
}

describe('PhoneCall', () => {
  it('rings, greets and then waits for an answer', () => {
    const call = startCall();
    expect(call.step).toBe('ringing');
    pass(call, 2.5);
    expect(call.step).toBe('greeting');
    expect(call.replies).toHaveLength(0);
    pass(call, readingSeconds(contact.greeting));
    expect(call.step).toBe('choosing');
    expect(call.replies).toHaveLength(2);
    pass(call, 60);
    expect(call.step).toBe('choosing');
  });

  it.each([
    [0, 'comes'],
    [1, 'staysAway'],
  ] as const)('ends after reply %i with «%s»', (index, result) => {
    const call = startCall();
    pass(call, 6);
    call.choose(index);
    expect(call.step).toBe('replying');
    pass(call, 4);
    expect(call.step).toBe('ended');
    expect(call.result).toBe(result);
  });

  it.each([
    ['alreadyHere', contact.alreadyHere],
    ['busy', contact.busy],
    ['noSignal', NO_SIGNAL],
  ] as const)('nobody comes if the obstacle is %s', (obstacle, text) => {
    const call = startCall(obstacle);
    pass(call, 10);
    expect(call.step).toBe('ended');
    expect(call.result).toBe('staysAway');
    expect(call.spoken.map((line) => line.text)).toEqual([text]);
  });

  it('ignores a choice while it rings and can be hung up', () => {
    const call = startCall();
    call.choose(0);
    expect(call.step).toBe('ringing');
    call.hangUp();
    pass(call, 5);
    expect(call.step).toBe('ended');
    expect(call.result).toBe('staysAway');
  });
});
