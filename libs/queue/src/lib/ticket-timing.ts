import { SLA_THRESHOLD_MS, Ticket } from '@livedesk/models';

export function waitingMs(ticket: Ticket, now: number): number {
  return now - ticket.createdAt;
}

export function isOverdue(ticket: Ticket, now: number): boolean {
  if (ticket.status !== 'waiting') return false;

  return waitingMs(ticket, now) > SLA_THRESHOLD_MS[ticket.priority];
}
