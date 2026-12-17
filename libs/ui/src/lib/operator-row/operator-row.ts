import { Component, input } from '@angular/core';
import { Operator, Ticket } from '@livedesk/models';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'ld-operator-row',
  imports: [StatusBadge],
  templateUrl: './operator-row.html',
  styleUrl: './operator-row.scss',
})
export class OperatorRow {
  readonly operator = input.required<Operator>();
  readonly ticket = input<Ticket | null>(null);
}
