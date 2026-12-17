import { Component, computed, input } from '@angular/core';
import {
  SLA_THRESHOLD_MS,
  Ticket,
  TicketChannel,
  TicketStatus,
} from '@livedesk/models';
import { PriorityBadge } from '../priority-badge/priority-badge';
import { formatDuration } from '../format-duration';

const CHANNEL_LABELS: Readonly<Record<TicketChannel, string>> = {
  call: 'Call',
  chat: 'Chat',
};

const ELAPSED_LABELS: Readonly<Record<TicketStatus, string>> = {
  waiting: 'Waiting',
  in_progress: 'In progress',
  closed: 'Closed',
};

// Share of the SLA threshold from which the fuse turns yellow
const FUSE_WARN_RATIO = 0.75;

@Component({
  selector: 'ld-ticket-card',
  imports: [PriorityBadge],
  templateUrl: './ticket-card.html',
  styleUrl: './ticket-card.scss',
})
export class TicketCard {
  readonly ticket = input.required<Ticket>();
  readonly elapsedMs = input.required<number>();
  readonly overdue = input(false);

  // Share of the SLA threshold the ticket has waited, from 0 to 1; null when not waiting
  protected readonly fuse = computed<number | null>(() => {
    const ticket = this.ticket();
    if (ticket.status !== 'waiting') return null;
    return Math.min(this.elapsedMs() / SLA_THRESHOLD_MS[ticket.priority], 1);
  });
  protected readonly fuseWarn = computed(
    () => (this.fuse() ?? 0) >= FUSE_WARN_RATIO,
  );
  protected readonly elapsedLabel = computed(
    () => ELAPSED_LABELS[this.ticket().status],
  );
  protected readonly channelLabel = computed(
    () => CHANNEL_LABELS[this.ticket().channel],
  );
  protected readonly elapsed = computed(() => formatDuration(this.elapsedMs()));
}
