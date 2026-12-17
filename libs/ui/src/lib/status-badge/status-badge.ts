import { Component, computed, input } from '@angular/core';
import { OperatorStatus } from '@livedesk/models';

const STATUS_LABELS: Readonly<Record<OperatorStatus, string>> = {
  online: 'Online',
  busy: 'Busy',
  break: 'On break',
  offline: 'Offline',
};

@Component({
  selector: 'ld-status-badge',
  template: `{{ label() }}`,
  styleUrl: './status-badge.scss',
  host: { '[attr.data-status]': 'status()' },
})
export class StatusBadge {
  readonly status = input.required<OperatorStatus>();
  protected readonly label = computed(() => STATUS_LABELS[this.status()]);
}
