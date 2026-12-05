import { ServerEvent } from './server-event';

describe('ServerEvent', () => {
  it('rejects an invalid event', () => {
    const testEvent = {
      event: 'event',
      data: null,
    };
    expect(ServerEvent.safeParse(testEvent).success).toBe(false);
  });
  it('rejects an invalid data for command.rejected event', () => {
    const testEvent = {
      event: 'command.rejected',
      data: {
        command: '123',
        reason: 'test',
      },
    };
    expect(ServerEvent.safeParse(testEvent).success).toBe(false);
  });
  it('accepts a command.rejected event', () => {
    const testEvent = {
      event: 'command.rejected',
      data: {
        command: 'session.identify',
        reason: 'not-identified',
      },
    };
    expect(ServerEvent.parse(testEvent)).toEqual(testEvent);
  });
});
