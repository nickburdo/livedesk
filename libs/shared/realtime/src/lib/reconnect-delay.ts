import { Random } from '@livedesk/desk-engine';

const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30000;

export function reconnectDelay(attempt: number, random: Random): number {
  const cap = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** attempt);

  return Math.floor(random.next() * cap);
}
