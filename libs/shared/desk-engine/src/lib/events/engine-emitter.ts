import { ServerEvent } from '@livedesk/models';

// ID of one client connection; the wrapper assigns it
export type SessionId = string;

// Who gets the event
export type Recipient =
  | { readonly kind: 'all' }
  | { readonly kind: 'session'; readonly sessionId: SessionId };

export interface EngineEvent {
  readonly recipient: Recipient;
  readonly event: ServerEvent;
}

export type EngineListener = (event: EngineEvent) => void;

export class EngineEmitter {
  private readonly listeners = new Set<EngineListener>();

  //Returns unsubscriber that removes the listener
  public subscribe(listener: EngineListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public emit(event: EngineEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
