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

test('ends more than 25 metres away or in a vehicle', () => {
  const invitation = new Invitation();
  const join = () => {
    invitation.update(10, true);
    invitation.answer(true);
  };
  join();
  expect(invitation.update(24, true)).toBe(false);
  expect(invitation.update(26, true)).toBe(true);
  expect(invitation.state).toBe('apart');
  join();
  expect(invitation.update(5, false)).toBe(true);
  expect(invitation.state).toBe('apart');
});
