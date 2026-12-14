import { Observable } from 'rxjs';
import { ClientCommand, ConnectionState, ServerEvent } from '@livedesk/models';
import { Signal } from '@angular/core';

export abstract class SocketTransport {
  abstract readonly events$: Observable<ServerEvent>;
  abstract readonly state: Signal<ConnectionState>;
  abstract connect(): void;
  abstract disconnect(): void;
  abstract send(command: ClientCommand): void;
}
