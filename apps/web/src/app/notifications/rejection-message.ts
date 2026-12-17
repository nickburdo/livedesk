import { RejectionReason } from '@livedesk/models';
import { Rejection } from '@livedesk/queue';

// Reasons are described in docs/messages.md, section 5
const REJECTION_MESSAGES: Readonly<Record<RejectionReason, string>> = {
  'not-identified': 'Choose who you are before taking actions.',
  'forbidden-for-role': 'Your role can’t do this.',
  'operator-not-found': 'This operator no longer exists.',
  'ticket-not-found': 'This ticket no longer exists.',
  'ticket-not-waiting': 'This ticket was already taken.',
  'operator-not-online': 'This operator isn’t available right now.',
  'ticket-not-in-progress': 'This ticket is no longer in progress.',
  'not-assigned-operator': 'This ticket belongs to another operator.',
  'operator-busy': 'Close your current ticket first.',
};

export function rejectionMessage(rejection: Rejection): string {
  return REJECTION_MESSAGES[rejection.reason];
}
