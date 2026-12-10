import { Operator, Ticket } from '@livedesk/models';
import { findTicketAndOperator } from './auto-assign';

const getTicket = ({
  id = 't1',
  priority = 'normal',
  status = 'waiting',
  createdAt = 0,
}: Partial<Ticket>): Ticket => ({
  id,
  customerName: 'Joe Doe',
  channel: 'call',
  priority,
  status,
  createdAt,
  assignedOperatorId: null,
  assignedAt: null,
  closedAt: null,
});

const getOperator = ({
  id = 'op-1',
  status = 'online',
  idleSince = 0,
}: Partial<Operator>): Operator => ({
  id,
  name: 'Anna',
  status,
  currentTicketId: null,
  idleSince,
});

describe('AutoAssign', () => {
  it('returns null when no ticket is waiting', () => {
    const tickets = [
      getTicket({ status: 'in_progress' }),
      getTicket({ status: 'closed' }),
    ];
    const operators = [getOperator({})];

    expect(findTicketAndOperator(tickets, operators)).toBeNull();
  });

  it('returns null when no operator is online', () => {
    const tickets = [getTicket({})];
    const operators = [
      getOperator({ status: 'busy' }),
      getOperator({ status: 'break' }),
      getOperator({ status: 'offline' }),
    ];

    expect(findTicketAndOperator(tickets, operators)).toBeNull();
  });

  it('picks the waiting ticket with the highest priority', () => {
    const tickets = [
      getTicket({ id: 't-1', priority: 'low' }),
      getTicket({ id: 't-2', priority: 'normal' }),
      getTicket({ id: 't-3', priority: 'high' }),
    ];
    const operators = [getOperator({})];

    expect(findTicketAndOperator(tickets, operators)?.ticket).toMatchObject({
      id: 't-3',
    });
  });

  it('picks the oldest ticket among equal priority', () => {
    const tickets = [
      getTicket({ id: 't-1', priority: 'high', createdAt: 2000 }),
      getTicket({ id: 't-2', priority: 'high', createdAt: 1000 }),
    ];
    const operators = [getOperator({})];

    expect(findTicketAndOperator(tickets, operators)?.ticket).toMatchObject({
      id: 't-2',
    });
  });

  it('picks the earlier ticket in the list when priority and createdAt are equal', () => {
    const tickets = [
      getTicket({ id: 't-1', createdAt: 1000 }),
      getTicket({ id: 't-2', createdAt: 1000 }),
    ];
    const operators = [getOperator({})];

    expect(findTicketAndOperator(tickets, operators)?.ticket).toMatchObject({
      id: 't-1',
    });
  });

  it('ignores tickets that are not waiting', () => {
    const tickets = [
      getTicket({ id: 't-1', status: 'in_progress', priority: 'high' }),
      getTicket({ id: 't-2', status: 'waiting', priority: 'low' }),
    ];
    const operators = [getOperator({})];

    expect(findTicketAndOperator(tickets, operators)?.ticket).toMatchObject({
      id: 't-2',
    });
  });

  it('picks the operator idle the longest', () => {
    const tickets = [getTicket({})];
    const operators = [
      getOperator({ id: 'op-1', idleSince: 2000 }),
      getOperator({ id: 'op-2', idleSince: 1000 }),
    ];

    expect(findTicketAndOperator(tickets, operators)?.operator).toMatchObject({
      id: 'op-2',
    });
  });

  it('picks the earlier operator in the list when idleSince is equal', () => {
    const tickets = [getTicket({})];
    const operators = [
      getOperator({ id: 'op-1', idleSince: 1000 }),
      getOperator({ id: 'op-2', idleSince: 1000 }),
    ];

    expect(findTicketAndOperator(tickets, operators)?.operator).toMatchObject({
      id: 'op-1',
    });
  });

  it('ignores operators that are not online', () => {
    const tickets = [getTicket({})];
    const operators = [
      getOperator({ id: 'op-1', status: 'busy' }),
      getOperator({ id: 'op-2', status: 'break' }),
      getOperator({ id: 'op-3', status: 'online' }),
    ];

    expect(findTicketAndOperator(tickets, operators)?.operator).toMatchObject({
      id: 'op-3',
    });
  });
});
