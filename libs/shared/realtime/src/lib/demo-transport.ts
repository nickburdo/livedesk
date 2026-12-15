import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { ClientCommand, ConnectionState, ServerEvent } from '@livedesk/models';
import { SocketTransport } from './socket-transport';
import { Subject } from 'rxjs';
import { ENGINE_PORTS } from './realtime-tokens';
import {
  DEFAULT_ENGINE_CONFIG,
  DeskEngine,
  TimerId,
} from '@livedesk/desk-engine';

const DEMO_SESSION_ID = 'demo';
const MIN_DELAY_MS = 50;
const MAX_DELAY_MS = 150;

@Injectable()
export class DemoTransport extends SocketTransport {
  private readonly ports = inject(ENGINE_PORTS);
  private readonly engine = new DeskEngine(this.ports, DEFAULT_ENGINE_CONFIG);
  private readonly incoming = new Subject<ServerEvent>();
  private readonly connectionState = signal<ConnectionState>('offline');
  private readonly pending = new Set<TimerId>();
  private lastDeliveryAt = 0;
  private unsubscribe: (() => void) | null = null;
  readonly events$ = this.incoming.asObservable();
  readonly state = this.connectionState.asReadonly();

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.disconnect());
  }

  override connect(): void {
    if (this.connectionState() === 'connected') return;

    this.unsubscribe = this.engine.subscribe((event) => {
      this.deliverLater(event.event);
    });
    this.engine.connect(DEMO_SESSION_ID);
    this.engine.start();
    this.connectionState.set('connected');
  }

  override disconnect(): void {
    if (this.connectionState() === 'offline') return;

    this.engine.disconnect(DEMO_SESSION_ID);
    this.engine.stop();
    this.unsubscribe?.();
    this.unsubscribe = null;
    [...this.pending].forEach((timerId) =>
      this.ports.scheduler.cancel(timerId),
    );
    this.pending.clear();
    this.connectionState.set('offline');
  }

  override send(command: ClientCommand): void {
    if (this.connectionState() !== 'connected') {
      console.warn(`Command ${command.event} dropped: not connected`);
      return;
    }

    this.engine.handleCommand(DEMO_SESSION_ID, command);
  }

  private deliverLater(message: ServerEvent): void {
    const now = this.ports.clock.now();
    const delay =
      MIN_DELAY_MS + this.ports.random.next() * (MAX_DELAY_MS - MIN_DELAY_MS);
    const at = Math.max(this.lastDeliveryAt, now + delay);
    this.lastDeliveryAt = at;
    const timerId = this.ports.scheduler.schedule(() => {
      this.pending.delete(timerId);
      this.incoming.next(message);
    }, at - now);
    this.pending.add(timerId);
  }
}
