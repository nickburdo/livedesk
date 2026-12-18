import { Component, computed, inject, input } from '@angular/core';
import { Store } from '@ngrx/store';
import { Ticket } from '@livedesk/models';
import { OperatorPanelActions, queueFeature } from '@livedesk/queue';
import { SettableStatus, StatusSwitch, TicketCard } from '@livedesk/ui';
import { NowService } from '../time/now.service';

@Component({
  selector: 'ld-operator-desk',
  imports: [TicketCard, StatusSwitch],
  templateUrl: './operator-desk.html',
  styleUrl: './operator-desk.scss',
})
export class OperatorDesk {
  readonly operatorId = input.required<string>();

  private readonly store = inject(Store);
  private readonly now = inject(NowService).now;
  private readonly operators = this.store.selectSignal(
    queueFeature.selectOperatorEntities,
  );
  private readonly tickets = this.store.selectSignal(
    queueFeature.selectTicketEntities,
  );

  protected readonly isConnected = this.store.selectSignal(
    queueFeature.selectIsConnected,
  );
  protected readonly synced = this.store.selectSignal(
    queueFeature.selectSynced,
  );
  protected readonly operator = computed(
    () => this.operators()[this.operatorId()] ?? null,
  );
  protected readonly ticket = computed<Ticket | null>(() => {
    const ticketId = this.operator()?.currentTicketId;
    if (!ticketId) return null;
    return this.tickets()[ticketId] ?? null;
  });
  protected readonly elapsedMs = computed(() => {
    const now = this.now();
    return now - (this.ticket()?.assignedAt ?? now);
  });

  protected setStatus(status: SettableStatus): void {
    this.store.dispatch(OperatorPanelActions.setStatus({ status }));
  }

  protected close(ticketId: string): void {
    this.store.dispatch(OperatorPanelActions.closeTicket({ ticketId }));
  }
}
