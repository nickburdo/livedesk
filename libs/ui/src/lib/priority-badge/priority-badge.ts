import { Component, computed, input } from '@angular/core';
import { TicketPriority } from '@livedesk/models';

const PRIORITY_LABELS: Readonly<Record<TicketPriority, string>> = {
  high: 'High',
  normal: 'Normal',
  low: 'Low',
};

@Component({
  selector: 'ld-priority-badge',
  template: '{{ label() }}',
  styleUrl: './priority-badge.scss',
  host: { '[attr.data-priority]': 'priority()' },
})
export class PriorityBadge {
  readonly priority = input.required<TicketPriority>();
  protected readonly label = computed(() => PRIORITY_LABELS[this.priority()]);
}
