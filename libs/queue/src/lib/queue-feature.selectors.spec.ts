import { Snapshot } from '@livedesk/models';
import { queueFeature, selectTicketOfOperator } from './queue-feature';
import { ConnectionActions, SocketActions } from './queue-actions';
import { initialQueueState } from './queue-state';
import {
  makeOperator,
  makeSnapshot,
  makeTicket,
} from './testing/queue-fixtures';

describe('Queue feature selectors', () => {
  function rootFrom(snapshot: Snapshot) {
    return {
      queue: queueFeature.reducer(
        initialQueueState,
        SocketActions.snapshotReceived({ snapshot }),
      ),
    };
  }

  it('waiting tickets are sorted by priority, then by waiting time', () => {
    const snapshot: Snapshot = makeSnapshot({
      tickets: [
        makeTicket({ id: 'low', priority: 'low', createdAt: 0 }),
        makeTicket({ id: 'normal-late', priority: 'normal', createdAt: 20 }),
        makeTicket({ id: 'high', priority: 'high', createdAt: 30 }),
        makeTicket({ id: 'normal-early', priority: 'normal', createdAt: 10 }),
        makeTicket({ id: 'busy', status: 'in_progress' }),
      ],
    });
    const root = rootFrom(snapshot);

    expect(queueFeature.selectWaitingTickets(root).map((t) => t.id)).toEqual([
      'high',
      'normal-early',
      'normal-late',
      'low',
    ]);
  });

  it('tickets in progress are sorted by assignment time', () => {
    const snapshot: Snapshot = makeSnapshot({
      tickets: [
        makeTicket({ id: 'late', status: 'in_progress', assignedAt: 20 }),
        makeTicket({ id: 'early', status: 'in_progress', assignedAt: 10 }),
        makeTicket({ id: 'waiting' }),
      ],
    });
    const root = rootFrom(snapshot);

    expect(queueFeature.selectInProgressTickets(root).map((t) => t.id)).toEqual(
      ['early', 'late'],
    );
  });

  it('each operator comes with its current ticket', () => {
    const ticket = makeTicket({ id: 't-1', status: 'in_progress' });
    const withTicket = makeOperator({
      id: 'op-1',
      status: 'busy',
      currentTicketId: 't-1',
    });
    const idle = makeOperator({ id: 'op-2' });
    const broken = makeOperator({ id: 'op-3', currentTicketId: 't-missing' });
    const snapshot: Snapshot = makeSnapshot({
      tickets: [ticket],
      operators: [withTicket, idle, broken],
    });
    const root = rootFrom(snapshot);

    expect(queueFeature.selectOperatorsWithTickets(root)).toEqual([
      { operator: withTicket, ticket },
      { operator: idle, ticket: null },
      { operator: broken, ticket: null },
    ]);
  });

  it('free operators are the online ones', () => {
    const snapshot: Snapshot = makeSnapshot({
      operators: [
        makeOperator({ id: 'op-1' }),
        makeOperator({ id: 'op-2' }),
        makeOperator({ id: 'op-3', status: 'busy' }),
        makeOperator({ id: 'op-4', status: 'break' }),
        makeOperator({ id: 'op-5', status: 'offline' }),
      ],
    });
    const root = rootFrom(snapshot);

    expect(queueFeature.selectFreeOperatorCount(root)).toBe(2);
  });

  it('closed tickets are counted', () => {
    const snapshot: Snapshot = makeSnapshot({
      tickets: [
        makeTicket({ id: 'c-1', status: 'closed' }),
        makeTicket({ id: 'c-2', status: 'closed' }),
        makeTicket({ id: 'w-1' }),
      ],
    });
    const root = rootFrom(snapshot);

    expect(queueFeature.selectClosedCount(root)).toBe(2);
  });

  it('isConnected follows the connection state', () => {
    expect(
      queueFeature.selectIsConnected({ queue: initialQueueState }),
    ).toBeFalsy();

    const root = {
      queue: queueFeature.reducer(
        initialQueueState,
        ConnectionActions.stateChanged({ state: 'connected' }),
      ),
    };

    expect(queueFeature.selectIsConnected(root)).toBeTruthy();

    const reconnecting = {
      queue: queueFeature.reducer(
        root.queue,
        ConnectionActions.stateChanged({ state: 'reconnecting' }),
      ),
    };

    expect(queueFeature.selectIsConnected(reconnecting)).toBeFalsy();
  });

  it("selectTicketOfOperator returns the operator's ticket", () => {
    const ticket = makeTicket({ id: 't-1', status: 'in_progress' });
    const snapshot: Snapshot = makeSnapshot({
      tickets: [ticket],
      operators: [
        makeOperator({ id: 'op-1', status: 'busy', currentTicketId: 't-1' }),
        makeOperator({ id: 'op-2' }),
        makeOperator({ id: 'op-3', currentTicketId: 't-missing' }),
      ],
    });
    const root = rootFrom(snapshot);

    expect(selectTicketOfOperator('op-1')(root)).toEqual(ticket);
    expect(selectTicketOfOperator('op-2')(root)).toBeNull();
    expect(selectTicketOfOperator('op-x')(root)).toBeNull();
    expect(selectTicketOfOperator('op-3')(root)).toBeNull();
  });
});
