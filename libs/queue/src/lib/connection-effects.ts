import { Actions, createEffect, ofType } from '@ngrx/effects';
import { inject } from '@angular/core';
import { SocketTransport } from '@livedesk/realtime';
import { toObservable } from '@angular/core/rxjs-interop';
import { ConnectionActions } from './queue-actions';
import { filter, map, tap } from 'rxjs';
import { CURRENT_ROLE } from './queue-tokens';
import { SessionRole } from '@livedesk/models';

export const connectionState = createEffect(
  (transport = inject(SocketTransport)) =>
    toObservable(transport.state).pipe(
      map((state) => ConnectionActions.stateChanged({ state })),
    ),
  { functional: true },
);

export const syncOnConnect = createEffect(
  (
    action$ = inject(Actions),
    transport = inject(SocketTransport),
    role = inject(CURRENT_ROLE),
  ) =>
    action$.pipe(
      ofType(ConnectionActions.stateChanged),
      filter((connection) => connection.state === 'connected'),
      tap(() => {
        const current = role();
        if (current !== null) {
          transport.send({
            event: 'session.identify',
            data: current,
          });
        }
        transport.send({
          event: 'snapshot.request',
          data: null,
        });
      }),
    ),
  { functional: true, dispatch: false },
);

export const identifyOnRoleChange = createEffect(
  (transport = inject(SocketTransport), role = inject(CURRENT_ROLE)) =>
    toObservable(role).pipe(
      filter(
        (current): current is SessionRole =>
          current !== null && transport.state() === 'connected',
      ),
      tap((current) => {
        transport.send({ event: 'session.identify', data: current });
      }),
    ),
  { functional: true, dispatch: false },
);
