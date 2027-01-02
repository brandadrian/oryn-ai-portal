import { expect, test } from 'vitest';
import { Invitation } from '../../src/domain/football/invitation';

test('asks once per visit, only on foot', () => {
  const invitation = new Invitation();
  expect(invitation.update(10, false)).toBe(false);
  expect(invitation.update(10, true)).toBe(true);
  expect(invitation.state).toBe('asked');
  invitation.answer(false);
  for (const distance of [20, 10, 39, 5]) invitation.update(distance, true);
  expect(invitation.state).toBe('declined');
  invitation.update(41, true);
  invitation.update(14, true);
  expect(invitation.state).toBe('asked');
});

test('does not ask again in the same visit after the end, except for the mission', () => {
  const invitation = new Invitation();
  invitation.update(10, true);
  invitation.answer(true);
  expect(invitation.update(12, true)).toBe(false);
  invitation.end();
  expect(invitation.update(12, true)).toBe(false);
  expect(invitation.state).toBe('declined');
  invitation.renew();
  expect(invitation.update(12, true)).toBe(true);
  expect(invitation.state).toBe('asked');
});
