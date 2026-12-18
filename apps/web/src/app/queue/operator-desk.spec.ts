import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Snapshot } from '@livedesk/models';
import {
  makeOperator,
  makeSnapshot,
  makeTicket,
} from '@livedesk/models/testing';
import { queueFeature, SocketActions } from '@livedesk/queue';
import { provideState, provideStore, Store } from '@ngrx/store';
import { NowService } from '../time/now.service';
import { OperatorDesk } from './operator-desk';

describe('OperatorDesk', () => {
  const NOW = 100_000;
  const ADA = makeTicket({
    id: 't-1',
    customerName: 'Ada',
    status: 'in_progress',
    assignedOperatorId: 'op-1',
    assignedAt: NOW - 30_000,
  });
  const BUSY = makeOperator({
    id: 'op-1',
    status: 'busy',
    currentTicketId: 't-1',
  });
  const FREE = makeOperator({ id: 'op-1', status: 'online' });

  async function prepare(operatorId = 'op-1') {
    TestBed.configureTestingModule({
      providers: [
        provideStore(),
        provideState(queueFeature),
        { provide: NowService, useValue: { now: signal(NOW) } },
      ],
    });
    const store = TestBed.inject(Store);
    const fixture = TestBed.createComponent(OperatorDesk);
    fixture.componentRef.setInput('operatorId', operatorId);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const snapshotArrives = async (snapshot: Snapshot) => {
      store.dispatch(SocketActions.snapshotReceived({ snapshot }));
      await fixture.whenStable();
    };
    const button = (text: string) =>
      [...host.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === text,
      );

    return { host, snapshotArrives, button };
  }

  it('before the snapshot shows loading', async () => {
    const { host } = await prepare();

    expect(host.textContent).toContain('Loading your desk…');
    expect(host.textContent).not.toContain('Operator not found');
  });

  it('without a connection actions are off', async () => {
    const { button, snapshotArrives } = await prepare();
    await snapshotArrives(makeSnapshot({ operators: [BUSY], tickets: [ADA] }));

    expect(button('Close ticket')?.disabled).toBe(true);

    await snapshotArrives(makeSnapshot({ operators: [FREE] }));

    expect(button('On break')?.disabled).toBe(true);
  });

  it('an unknown operator is reported', async () => {
    const { host, snapshotArrives } = await prepare('op-9');
    await snapshotArrives(makeSnapshot({ operators: [FREE] }));

    expect(host.textContent).toContain('Operator not found.');
  });
});
