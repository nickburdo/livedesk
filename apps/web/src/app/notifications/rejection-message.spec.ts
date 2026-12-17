import { rejectionMessage } from './rejection-message';

describe('rejectionMessage', () => {
  it('returns the text for the reason', () => {
    expect(
      rejectionMessage({
        command: 'operator.set-status',
        reason: 'operator-busy',
      }),
    ).toBe('Close your current ticket first.');
  });
});
