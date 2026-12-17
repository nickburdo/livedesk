import { isOverdue, waitingMs } from './ticket-timing';
import { makeTicket } from '@livedesk/models/testing';
import { TicketPriority } from '@livedesk/models';

describe('Ticket timing', () => {
  it('waitingMs is the time since creation', () => {
    expect(waitingMs(makeTicket({ id: 't-1', createdAt: 1000 }), 4000)).toBe(
      3000,
    );
  });

  const OVERDUE_TABLE: {
    priority: TicketPriority;
    waited: number;
    overdue: boolean;
  }[] = [
    { priority: 'high', waited: 30_000, overdue: false },
    { priority: 'high', waited: 30_001, overdue: true },
    { priority: 'normal', waited: 60_000, overdue: false },
    { priority: 'normal', waited: 60_001, overdue: true },
    { priority: 'low', waited: 120_000, overdue: false },
    { priority: 'low', waited: 120_001, overdue: true },
  ];
  it.each(OVERDUE_TABLE)(
    '$priority ticket after $waited ms: overdue $overdue',
    ({ priority, waited, overdue }) => {
      expect(
        isOverdue(makeTicket({ id: 't-1', priority, createdAt: 0 }), waited),
      ).toBe(overdue);
    },
  );

  it('a ticket in progress is never overdue', () => {
    expect(
      isOverdue(
        makeTicket({ id: 't-1', status: 'in_progress', createdAt: 0 }),
        1_000_000,
      ),
    ).toBeFalsy();
  });
});
