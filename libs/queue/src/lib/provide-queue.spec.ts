import { Subject } from 'rxjs';
import { ConnectionState, ServerEvent } from '@livedesk/models';
import { signal } from '@angular/core';
import { provideStore, Store } from '@ngrx/store';
import { provideQueue } from './provide-queue';
import { SocketTransport } from '@livedesk/realtime';
import { CURRENT_ROLE } from './queue-tokens';
import { TestBed } from '@angular/core/testing';
import { makeSnapshot, makeTicket } from './testing/queue-fixtures';
import { queueFeature } from './queue-feature';
import { QueuePageActions } from './queue-actions';

describe('Provide Queue', () => {
  function prepare() {
    const events$ = new Subject<ServerEvent>();
    const state = signal<ConnectionState>('offline');
    const send = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideStore(),
        provideQueue(),
        { provide: SocketTransport, useValue: { events$, state, send } },
        { provide: CURRENT_ROLE, useValue: signal(null) },
      ],
    });
    const store = TestBed.inject(Store);

    return { store, events$, state, send };
  }

  it('a transport event reaches the store', () => {
    const { store, events$ } = prepare();
    const ticket = makeTicket({ id: 't-1' });
    const snapshot = makeSnapshot({ tickets: [ticket] });
    events$.next({ event: 'snapshot', data: snapshot });

    expect(store.selectSignal(queueFeature.selectAllTickets)()).toEqual([
      ticket,
    ]);
  });

  it('connecting requests a snapshot', () => {
    const { store, send, state } = prepare();
    state.set('connected');
    TestBed.tick();

    expect(store.selectSignal(queueFeature.selectIsConnected)()).toBe(true);
    expect(send).toHaveBeenCalledExactlyOnceWith({
      event: 'snapshot.request',
      data: null,
    });
  });

  it('a screen action becomes a command', () => {
    const { store, send } = prepare();
    store.dispatch(
      QueuePageActions.assignTicket({ ticketId: 't-1', operatorId: 'op-1' }),
    );

    expect(send).toHaveBeenLastCalledWith({
      event: 'ticket.assign',
      data: { ticketId: 't-1', operatorId: 'op-1' },
    });
  });
});
