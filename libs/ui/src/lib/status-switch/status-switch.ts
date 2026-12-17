import { Component, computed, input, output } from '@angular/core';
import { OperatorStatus } from '@livedesk/models';

// Statuses an operator chooses; busy is set by the server only.
// Same as SettableOperatorStatus in libs/queue, which libs/ui can't import.
export type SettableStatus = Exclude<OperatorStatus, 'busy'>;

const STATUS_OPTIONS: readonly { value: SettableStatus; label: string }[] = [
  { value: 'online', label: 'Online' },
  { value: 'break', label: 'On break' },
  { value: 'offline', label: 'Offline' },
];

@Component({
  selector: 'ld-status-switch',
  templateUrl: './status-switch.html',
  styleUrl: './status-switch.scss',
})
export class StatusSwitch {
  readonly status = input.required<OperatorStatus>();
  readonly disabled = input(false);
  readonly statusChange = output<SettableStatus>();

  protected readonly options = STATUS_OPTIONS;
  protected readonly locked = computed(
    () => this.disabled() || this.status() === 'busy',
  );

  protected choose(value: SettableStatus): void {
    if (value !== this.status()) {
      this.statusChange.emit(value);
    }
  }
}
