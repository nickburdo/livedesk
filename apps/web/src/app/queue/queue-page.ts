import { Component, computed, inject } from '@angular/core';
import { Ticket } from '@livedesk/models';
import { Store } from '@ngrx/store';
import { NowService } from '../time/now.service';
import { isOverdue, queueFeature, waitingMs } from '@livedesk/queue';
import { AppHeader } from '../header/app-header';
import { OperatorRow, TicketCard } from '@livedesk/ui';

interface TicketView {
  readonly ticket: Ticket;
  readonly elapsedMs: number;
  readonly overdue: boolean;
}

@Component({
  selector: 'ld-queue-page',
  imports: [AppHeader, TicketCard, OperatorRow],
  templateUrl: './queue-page.html',
  styleUrl: './queue-page.scss',
})
export class QueuePage {
  private readonly store = inject(Store);
  private readonly now = inject(NowService).now;
  private readonly waiting = this.store.selectSignal(
    queueFeature.selectWaitingTickets,
  );
  private readonly inProgress = this.store.selectSignal(
    queueFeature.selectInProgressTickets,
  );

  protected readonly operatorsWithTickets = this.store.selectSignal(
    queueFeature.selectOperatorsWithTickets,
  );
  protected readonly closedCount = this.store.selectSignal(
    queueFeature.selectClosedCount,
  );
  protected readonly waitingViews = computed<TicketView[]>(() => {
    const now = this.now();
    return this.waiting().map((ticket) => ({
      ticket,
      elapsedMs: waitingMs(ticket, now),
      overdue: isOverdue(ticket, now),
    }));
  });
  protected readonly inProgressViews = computed<TicketView[]>(() => {
    const now = this.now();
    return this.inProgress().map((ticket) => ({
      ticket,
      elapsedMs: now - (ticket.assignedAt ?? now),
      overdue: false,
    }));
  });
}
