import { ClientCommand, ConnectionState, SessionRole } from '@livedesk/models';
import { signal } from '@angular/core';
import { SocketTransport } from '@livedesk/realtime';
import { Subject } from 'rxjs';
import { Action } from '@ngrx/store';
import { ConnectionActions } from './queue-actions';
import { TestBed } from '@angular/core/testing';
import {
  connectionState,
  identifyOnRoleChange,
  syncOnConnect,
} from './connection-effects';

describe('Connection effects', () => {
  const SUPERVISOR: SessionRole = { role: 'supervisor' };
  const OPERATOR: SessionRole = { role: 'operator', operatorId: 'op-1' };
  const SNAPSHOT_REQUEST: ClientCommand = {
    event: 'snapshot.request',
    data: null,
  };

  function prepare() {
    const state = signal<ConnectionState>('offline');
    const role = signal<SessionRole | null>(null);
    const send = vi.fn();
    const transport = { state, send } as unknown as SocketTransport;
    const actions$ = new Subject<Action>();

    const connectionBecomes = (next: ConnectionState) =>
      actions$.next(ConnectionActions.stateChanged({ state: next }));

    return { state, role, send, transport, actions$, connectionBecomes };
  }

  suite('Effect connectionState', () => {
    it('every connection change becomes an action', () => {
      const { transport, state } = prepare();
      const dispatched: Action[] = [];
      TestBed.runInInjectionContext(() => connectionState(transport)).subscribe(
        (action: Action) => dispatched.push(action),
      );
      TestBed.tick();
      state.set('reconnecting');
      TestBed.tick();
      state.set('connected');
      TestBed.tick();

      expect(dispatched).toEqual([
        ConnectionActions.stateChanged({ state: 'offline' }),
        ConnectionActions.stateChanged({ state: 'reconnecting' }),
        ConnectionActions.stateChanged({ state: 'connected' }),
      ]);
    });
  });

  suite('Effect syncOnConnect', () => {
    it('connecting sends identify, then a snapshot request', () => {
      const { transport, actions$, role, connectionBecomes, send } = prepare();
      role.set(OPERATOR);
      syncOnConnect(actions$, transport, role).subscribe();
      connectionBecomes('connected');

      expect(send.mock.calls).toEqual([
        [{ event: 'session.identify', data: OPERATOR }],
        [SNAPSHOT_REQUEST],
      ]);
    });

    it('without a role only the snapshot is requested', () => {
      const { transport, actions$, role, connectionBecomes, send } = prepare();
      syncOnConnect(actions$, transport, role).subscribe();
      connectionBecomes('connected');

      expect(send.mock.calls).toEqual([[SNAPSHOT_REQUEST]]);
    });

    it('every reconnect requests a snapshot again', () => {
      const { transport, actions$, role, connectionBecomes, send } = prepare();
      syncOnConnect(actions$, transport, role).subscribe();
      connectionBecomes('connected');
      connectionBecomes('reconnecting');
      connectionBecomes('connected');

      expect(send.mock.calls).toEqual([[SNAPSHOT_REQUEST], [SNAPSHOT_REQUEST]]);
    });

    it('other states send nothing', () => {
      const { transport, actions$, role, connectionBecomes, send } = prepare();
      syncOnConnect(actions$, transport, role).subscribe();
      connectionBecomes('reconnecting');
      connectionBecomes('offline');

      expect(send).not.toHaveBeenCalled();
    });
  });

  suite('Effect identifyOnRoleChange', () => {
    it('choosing a role while connected sends identify', () => {
      const { transport, role, send, state } = prepare();
      state.set('connected');
      TestBed.runInInjectionContext(() =>
        identifyOnRoleChange(transport, role),
      ).subscribe();
      TestBed.tick();
      role.set(SUPERVISOR);
      TestBed.tick();

      expect(send).toHaveBeenCalledExactlyOnceWith({
        event: 'session.identify',
        data: SUPERVISOR,
      });
    });

    it('changing the role sends identify again', () => {
      const { transport, role, send, state } = prepare();
      state.set('connected');
      TestBed.runInInjectionContext(() =>
        identifyOnRoleChange(transport, role),
      ).subscribe();
      TestBed.tick();
      role.set(SUPERVISOR);
      TestBed.tick();
      role.set(OPERATOR);
      TestBed.tick();

      expect(send).toHaveBeenCalledTimes(2);
      expect(send).toHaveBeenLastCalledWith({
        event: 'session.identify',
        data: OPERATOR,
      });
    });

    it('choosing a role without a connection sends nothing', () => {
      const { transport, role, send } = prepare();
      TestBed.runInInjectionContext(() =>
        identifyOnRoleChange(transport, role),
      ).subscribe();
      TestBed.tick();
      role.set(SUPERVISOR);
      TestBed.tick();

      expect(send).not.toHaveBeenCalled();
    });

    it('signing out sends nothing', () => {
      const { state, transport, role, send } = prepare();
      state.set('connected');
      role.set(SUPERVISOR);
      TestBed.runInInjectionContext(() =>
        identifyOnRoleChange(transport, role),
      ).subscribe();
      TestBed.tick();

      expect(send).toHaveBeenCalledOnce();

      role.set(null);
      TestBed.tick();

      expect(send).toHaveBeenCalledOnce();
    });
  });
});
