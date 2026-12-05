import { ClientCommand } from './client-command';

describe('ClientCommand', () => {
  it("rejects an invalid data for operator.set-status with status 'busy'", () => {
    const testEvent = {
      event: 'operator.set-status',
      data: {
        status: 'busy',
      },
    };
    expect(ClientCommand.safeParse(testEvent).success).toBe(false);
  });

  it('accepts an ticket.close command', () => {
    const testCommand = {
      event: 'ticket.close',
      data: {
        ticketId: '123',
      },
    };
    expect(ClientCommand.parse(testCommand)).toEqual(testCommand);
  });
});
