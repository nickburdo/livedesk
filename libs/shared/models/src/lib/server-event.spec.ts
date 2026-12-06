import { parseServerEvent } from './parse-message';

describe('ServerEvent', () => {
  const baseTicket = {
    id: 'ticket-1',
    customerName: 'Joe Doe',
    channel: 'call',
    priority: 'normal',
    status: 'waiting',
    createdAt: 1796551190480,
    assignedOperatorId: null,
    assignedAt: null,
    closedAt: null,
  };
  const assigned = {
    assignedOperatorId: 'operator-1',
    assignedAt: 1796553190480,
    status: 'in_progress',
  };
  const closed = {
    closedAt: 1796556885249,
    status: 'closed',
  };
  const busyOperator = {
    id: 'operator-1',
    name: 'Alise Smith',
    status: 'busy',
    currentTicketId: 'ticket-1',
    idleSince: null,
  };
  const onlineOperator = {
    ...busyOperator,
    status: 'online',
    idleSince: 1796550190480,
    currentTicketId: null,
  };
  it.each([
    {
      event: 'snapshot',
      data: {
        tickets: [{ ...baseTicket, ...assigned }],
        operators: [busyOperator],
        assignmentMode: 'auto',
      },
    },
    { event: 'ticket.created', data: baseTicket },
    {
      event: 'ticket.assigned',
      data: {
        ...baseTicket,
        ...assigned,
      },
    },
    { event: 'ticket.requeued', data: baseTicket },
    {
      event: 'ticket.closed',
      data: {
        ...baseTicket,
        ...assigned,
        ...closed,
      },
    },
    { event: 'operator.status-changed', data: onlineOperator },
    { event: 'assignment.mode-changed', data: { mode: 'manual' } },
    {
      event: 'command.rejected',
      data: {
        command: 'ticket.close',
        reason: 'not-identified',
      },
    },
  ])('accepts a $event event', ({ event, data }) => {
    const result = parseServerEvent({ event, data });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ event, data });
  });

  it('rejects an invalid event', () => {
    const testEvent = {
      event: 'event',
      data: baseTicket,
    };
    expect(parseServerEvent(testEvent).success).toBe(false);
  });

  it('rejects a command.rejected event with unknown command name', () => {
    const testEvent = {
      event: 'command.rejected',
      data: {
        command: '123',
        reason: 'not-identified',
      },
    };
    expect(parseServerEvent(testEvent).success).toBe(false);
  });

  it('rejects a command.rejected event with unknown reason', () => {
    const testEvent = {
      event: 'command.rejected',
      data: {
        command: 'ticket.close',
        reason: '123',
      },
    };
    expect(parseServerEvent(testEvent).success).toBe(false);
  });

  it.each([
    { name: 'null', value: null },
    { name: 'an array', value: [] },
    { name: 'a string', value: 'test' },
    { name: 'a number', value: 42 },
    { name: 'a message without data', value: { event: 'snapshot' } },
    { name: 'a message without event', value: { data: baseTicket } },
  ])('rejects $name', ({ value }) => {
    expect(parseServerEvent(value).success).toBe(false);
  });
});
