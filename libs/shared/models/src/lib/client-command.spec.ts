import { parseClientCommand } from './parse-message';

describe('ClientCommand', () => {
  it.each([
    {
      event: 'session.identify',
      data: { role: 'supervisor' },
    },
    {
      event: 'session.identify',
      data: { role: 'operator', operatorId: '123' },
    },
    {
      event: 'snapshot.request',
      data: null,
    },
    {
      event: 'ticket.assign',
      data: {
        ticketId: '123',
        operatorId: '456',
      },
    },
    {
      event: 'ticket.close',
      data: { ticketId: '123' },
    },
    {
      event: 'operator.set-status',
      data: { status: 'online' },
    },
    {
      event: 'assignment.set-mode',
      data: { mode: 'auto' },
    },
  ])('accepts a $event command', ({ event, data }) => {
    const result = parseClientCommand({ event, data });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ event, data });
  });

  it('rejects an invalid event', () => {
    const testCommand = {
      event: 'test',
      data: null,
    };
    expect(parseClientCommand(testCommand).success).toBe(false);
  });

  it('rejects a session.identify command for operator without operatorId', () => {
    const testCommand = {
      event: 'session.identify',
      data: { role: 'operator' },
    };
    expect(parseClientCommand(testCommand).success).toBe(false);
  });

  it('rejects the snapshot.request command with non-null data', () => {
    const testCommand = {
      event: 'snapshot.request',
      data: {},
    };
    expect(parseClientCommand(testCommand).success).toBe(false);
  });

  it("rejects invalid data for operator.set-status with status 'busy'", () => {
    const testCommand = {
      event: 'operator.set-status',
      data: { status: 'busy' },
    };
    expect(parseClientCommand(testCommand).success).toBe(false);
  });

  it.each([
    { name: 'null', value: null },
    { name: 'an array', value: [] },
    { name: 'a string', value: 'test' },
    { name: 'a number', value: 42 },
    { name: 'a message without data', value: { event: 'snapshot.request' } },
    { name: 'a message without event', value: { data: null } },
  ])('rejects $name', ({ value }) => {
    expect(parseClientCommand(value).success).toBe(false);
  });
});
