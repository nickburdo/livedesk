import { Component, computed, input } from '@angular/core';
import { ConnectionState } from '@livedesk/models';

const CONNECTION_LABELS: Readonly<Record<ConnectionState, string>> = {
  connected: 'Connected',
  reconnecting: 'Reconnecting…',
  offline: 'Offline',
};

@Component({
  selector: 'ld-connection-indicator',
  templateUrl: './connection-indicator.html',
  styleUrl: './connection-indicator.scss',
  host: { role: 'status' },
})
export class ConnectionIndicator {
  readonly state = input.required<ConnectionState>();
  protected readonly label = computed(() => CONNECTION_LABELS[this.state()]);
}
