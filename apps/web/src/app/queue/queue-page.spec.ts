import { TestBed } from '@angular/core/testing';
import { QueuePage } from './queue-page';
import { SessionRole, Snapshot } from '@livedesk/models';
import { signal } from '@angular/core';
import { provideState, provideStore, Store } from '@ngrx/store';
import {
  ConnectionActions,
  queueFeature,
  SocketActions,
} from '@livedesk/queue';
import { provideRouter } from '@angular/router';
import { SessionService } from '../session/session.service';
import { NowService } from '../time/now.service';
import { makeSnapshot, makeTicket } from '@livedesk/models/testing';

describe('QueuePage', () => {
  const NOW = 100_000;
  const SUPERVISOR: SessionRole = { role: 'supervisor' };
  const ADA = makeTicket({
    id: 't-1',
    customerName: 'Ada',
    createdAt: NOW - 65_000,
  });

  async function prepare(role: SessionRole) {
    const now = signal(NOW);
    TestBed.configureTestingModule({
      providers: [
        provideStore(),
        provideState(queueFeature),
        provideRouter([]),
        { provide: SessionService, useValue: { role: signal(role) } },
        { provide: NowService, useValue: { now } },
      ],
    });
    const store = TestBed.inject(Store);
    const dispatch = vi.spyOn(store, 'dispatch');
    const fixture = TestBed.createComponent(QueuePage);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const column = (label: string) => {
      const found = host.querySelector<HTMLElement>(`[aria-label="${label}"]`);
      if (!found) throw new Error(`No column ${label}`);
      return found;
    };
    const snapshotArrives = async (snapshot: Snapshot) => {
      store.dispatch(SocketActions.snapshotReceived({ snapshot }));
      await fixture.whenStable();
    };
    const connect = async () => {
      store.dispatch(ConnectionActions.stateChanged({ state: 'connected' }));
      await fixture.whenStable();
    };
    const button = (text: string) =>
      [...host.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === text,
      );

    return {
      now,
      dispatch,
      host,
      column,
      snapshotArrives,
      connect,
      button,
      fixture,
    };
  }

  it('times move with the clock', async () => {
    const { now, column, snapshotArrives, fixture } = await prepare(SUPERVISOR);
    await snapshotArrives(makeSnapshot({ tickets: [ADA] }));

    expect(column('Waiting').textContent).toContain('Waiting 1:05');

    now.set(NOW + 10_000);
    await fixture.whenStable();

    expect(column('Waiting').textContent).toContain('Waiting 1:15');
  });

  it('an overdue ticket is highlighted', async () => {
    const { column, snapshotArrives } = await prepare(SUPERVISOR);
    const fresh = makeTicket({ id: 't-3', createdAt: NOW - 1_000 });
    await snapshotArrives(makeSnapshot({ tickets: [ADA, fresh] }));

    const overdue = column('Waiting').querySelectorAll('.card.overdue');

    expect(overdue).toHaveLength(1);
    expect(overdue[0].textContent).toContain('Ada');
  });
});
