import { Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { AssignmentMode, Ticket } from '@livedesk/models';
import {
  isOverdue,
  QueuePageActions,
  queueFeature,
  waitingMs,
} from '@livedesk/queue';
import { AssignMenu, ModeSwitch, OperatorRow, TicketCard } from '@livedesk/ui';
import { AppHeader } from '../header/app-header';
import { OperatorDesk } from './operator-desk';
import { NowService } from '../time/now.service';
import { SessionService } from '../session/session.service';

interface TicketView {
  readonly ticket: Ticket;
  readonly elapsedMs: number;
  readonly overdue: boolean;
}

@Component({
  selector: 'ld-queue-page',
  imports: [
    AppHeader,
    TicketCard,
    OperatorRow,
    ModeSwitch,
    AssignMenu,
    OperatorDesk,
  ],
  templateUrl: './queue-page.html',
  styleUrl: './queue-page.scss',
})
export class QueuePage {
  private readonly store = inject(Store);
  private readonly now = inject(NowService).now;
  private readonly role = inject(SessionService).role;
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

  protected readonly isSupervisor = computed(
    () => this.role()?.role === 'supervisor',
  );
  protected readonly operatorId = computed(() => {
    const role = this.role();
    return role?.role === 'operator' ? role.operatorId : null;
  });
  protected readonly mode = this.store.selectSignal(
    queueFeature.selectAssignmentMode,
  );
  protected readonly isConnected = this.store.selectSignal(
    queueFeature.selectIsConnected,
  );
  protected readonly operators = this.store.selectSignal(
    queueFeature.selectAllOperators,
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

  protected setMode(mode: AssignmentMode): void {
    this.store.dispatch(QueuePageActions.setAssignmentMode({ mode }));
  }

  protected assign(ticketId: string, operatorId: string): void {
    this.store.dispatch(
      QueuePageActions.assignTicket({ ticketId, operatorId }),
    );
  }
}
