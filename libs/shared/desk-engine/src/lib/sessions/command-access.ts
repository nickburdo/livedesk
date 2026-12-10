import {
  ClientCommandName,
  RejectionReason,
  SessionRole,
} from '@livedesk/models';

// Commands any session may send, even without a role
const COMMON_COMMANDS: readonly ClientCommandName[] = [
  'session.identify',
  'snapshot.request',
];

const ALLOWED_COMMANDS: Readonly<
  Record<SessionRole['role'], readonly ClientCommandName[]>
> = {
  supervisor: ['ticket.assign', 'assignment.set-mode'],
  operator: ['ticket.close', 'operator.set-status'],
};

export function commandAccess(
  role: SessionRole | null | undefined,
  command: ClientCommandName,
): RejectionReason | null {
  if (role !== undefined && COMMON_COMMANDS.includes(command)) {
    return null;
  }

  if (role && ALLOWED_COMMANDS[role.role].includes(command)) {
    return null;
  }

  return role ? 'forbidden-for-role' : 'not-identified';
}
