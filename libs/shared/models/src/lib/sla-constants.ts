import { TicketPriority } from './ticket';

export const SLA_THRESHOLD_MS: Readonly<Record<TicketPriority, number>> = {
  high: 30_000,
  normal: 60_000,
  low: 120_000,
};
