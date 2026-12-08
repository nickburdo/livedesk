import { commandAccess } from './command-access';
import {
  ClientCommandName,
  RejectionReason,
  SessionRole,
} from '@livedesk/models';

interface AccessCase {
  readonly session: string;
  readonly value: SessionRole | null | undefined;
  readonly command: ClientCommandName;
  readonly expected: RejectionReason | null;
}

const sessionIdentify: readonly AccessCase[] = [
  {
    session: 'missing',
    value: undefined,
    command: 'session.identify',
    expected: 'not-identified',
  },
  {
    session: 'no role',
    value: null,
    command: 'session.identify',
    expected: null,
  },
  {
    session: 'supervisor',
    value: { role: 'supervisor' },
    command: 'session.identify',
    expected: null,
  },
  {
    session: 'operator',
    value: { role: 'operator', operatorId: 'op-1' },
    command: 'session.identify',
    expected: null,
  },
];

const snapshotRequest: readonly AccessCase[] = [
  {
    session: 'missing',
    value: undefined,
    command: 'snapshot.request',
    expected: 'not-identified',
  },
  {
    session: 'no role',
    value: null,
    command: 'snapshot.request',
    expected: null,
  },
  {
    session: 'supervisor',
    value: { role: 'supervisor' },
    command: 'snapshot.request',
    expected: null,
  },
  {
    session: 'operator',
    value: { role: 'operator', operatorId: 'op-1' },
    command: 'snapshot.request',
    expected: null,
  },
];

const ticketAssign: readonly AccessCase[] = [
  {
    session: 'missing',
    value: undefined,
    command: 'ticket.assign',
    expected: 'not-identified',
  },
  {
    session: 'no role',
    value: null,
    command: 'ticket.assign',
    expected: 'not-identified',
  },
  {
    session: 'supervisor',
    value: { role: 'supervisor' },
    command: 'ticket.assign',
    expected: null,
  },
  {
    session: 'operator',
    value: { role: 'operator', operatorId: 'op-1' },
    command: 'ticket.assign',
    expected: 'forbidden-for-role',
  },
];

const assignmentSetMode: readonly AccessCase[] = [
  {
    session: 'missing',
    value: undefined,
    command: 'assignment.set-mode',
    expected: 'not-identified',
  },
  {
    session: 'no role',
    value: null,
    command: 'assignment.set-mode',
    expected: 'not-identified',
  },
  {
    session: 'supervisor',
    value: { role: 'supervisor' },
    command: 'assignment.set-mode',
    expected: null,
  },
  {
    session: 'operator',
    value: { role: 'operator', operatorId: 'op-1' },
    command: 'assignment.set-mode',
    expected: 'forbidden-for-role',
  },
];

const ticketClose: readonly AccessCase[] = [
  {
    session: 'missing',
    value: undefined,
    command: 'ticket.close',
    expected: 'not-identified',
  },
  {
    session: 'no role',
    value: null,
    command: 'ticket.close',
    expected: 'not-identified',
  },
  {
    session: 'supervisor',
    value: { role: 'supervisor' },
    command: 'ticket.close',
    expected: 'forbidden-for-role',
  },
  {
    session: 'operator',
    value: { role: 'operator', operatorId: 'op-1' },
    command: 'ticket.close',
    expected: null,
  },
];

const operatorSetStatus: readonly AccessCase[] = [
  {
    session: 'missing',
    value: undefined,
    command: 'operator.set-status',
    expected: 'not-identified',
  },
  {
    session: 'no role',
    value: null,
    command: 'operator.set-status',
    expected: 'not-identified',
  },
  {
    session: 'supervisor',
    value: { role: 'supervisor' },
    command: 'operator.set-status',
    expected: 'forbidden-for-role',
  },
  {
    session: 'operator',
    value: { role: 'operator', operatorId: 'op-1' },
    command: 'operator.set-status',
    expected: null,
  },
];

describe('commandAccess', () => {
  it.each([
    ...sessionIdentify,
    ...snapshotRequest,
    ...ticketAssign,
    ...assignmentSetMode,
    ...ticketClose,
    ...operatorSetStatus,
  ])(`$session sends $command: $expected`, ({ value, command, expected }) => {
    expect(commandAccess(value, command)).toBe(expected);
  });
});
