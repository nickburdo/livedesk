import { reconnectDelay } from './reconnect-delay';
import { FakeRandom } from '@livedesk/desk-engine/testing';

describe('reconnectDelay', () => {
  const PAUSES_TABLE = [
    { attempt: 0, random: 0.5, expected: 500 },
    { attempt: 1, random: 0.5, expected: 1000 },
    { attempt: 3, random: 0.5, expected: 4000 },
    { attempt: 5, random: 0.5, expected: 15000 },
    { attempt: 10, random: 0.5, expected: 15000 },
    { attempt: 0, random: 0, expected: 0 },
    { attempt: 0, random: 0.9999, expected: 999 },
  ];
  it.each(PAUSES_TABLE)(
    'returns a random pause up to the cap (attempt #$attempt, random #$random)',
    ({ attempt, random, expected }) => {
      expect(reconnectDelay(attempt, new FakeRandom([random]))).toBe(expected);
    },
  );
});
