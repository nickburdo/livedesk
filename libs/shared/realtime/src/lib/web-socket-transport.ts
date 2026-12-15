import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import {
  ClientCommand,
  ConnectionState,
  parseServerEvent,
  ServerEvent,
} from '@livedesk/models';
import {
  ENGINE_PORTS,
  REALTIME_URL,
  WEB_SOCKET_FACTORY,
} from './realtime-tokens';
import { SocketTransport } from './socket-transport';
import { Subject } from 'rxjs';
import { TimerId } from '@livedesk/desk-engine';
import { reconnectDelay } from './reconnect-delay';

@Injectable()
export class WebSocketTransport extends SocketTransport {
  private readonly url = inject(REALTIME_URL);
  private readonly createSocket = inject(WEB_SOCKET_FACTORY);
  private readonly incoming = new Subject<ServerEvent>();
  private readonly connectionState = signal<ConnectionState>('offline');
  private socket: WebSocket | null = null;
  readonly events$ = this.incoming.asObservable();
  readonly state = this.connectionState.asReadonly();
  private readonly ports = inject(ENGINE_PORTS);
  private attempt = 0;
  private retryTimer: TimerId | null = null;

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.disconnect());
  }

  override connect(): void {
    if (this.connectionState() !== 'offline') return;
    this.connectionState.set('reconnecting');
    this.open();
  }

  override disconnect(): void {
    if (this.connectionState() === 'offline') return;

    this.connectionState.set('offline');

    if (this.retryTimer) {
      this.ports.scheduler.cancel(this.retryTimer);
      this.retryTimer = null;
    }

    this.attempt = 0;

    if (this.socket) {
      this.socket.onclose = null;
      this.socket.close();
      this.socket = null;
    }
  }

  override send(command: ClientCommand): void {
    if (this.connectionState() !== 'connected' || !this.socket) {
      console.warn(`Command ${command.event} dropped: not connected`);
      return;
    }

    this.socket.send(JSON.stringify(command));
  }

  private open(): void {
    try {
      this.socket = this.createSocket(this.url);
    } catch (error) {
      console.error('WebSocket creation failed', error);
      this.handleClose();
      return;
    }

    this.socket.onopen = () => this.handleOpen();
    this.socket.onmessage = (message) => this.handleMessage(message.data);
    this.socket.onclose = () => this.handleClose();
  }

  private handleOpen() {
    this.attempt = 0;
    this.connectionState.set('connected');
  }

  private handleMessage(data: unknown) {
    if (typeof data !== 'string') {
      console.warn('Invalid message from server');
      return;
    }

    let json: unknown;
    try {
      json = JSON.parse(data);
    } catch {
      console.warn('Invalid JSON from server');
      return;
    }

    const result = parseServerEvent(json);
    if (!result.success) {
      console.warn(result.error);
      return;
    }

    this.incoming.next(result.data);
  }

  private handleClose() {
    this.socket = null;
    this.connectionState.set('reconnecting');
    this.scheduleRetry();
  }

  private scheduleRetry(): void {
    const delay = reconnectDelay(this.attempt, this.ports.random);
    this.attempt += 1;
    this.retryTimer = this.ports.scheduler.schedule(() => this.retry(), delay);
  }

  private retry(): void {
    this.retryTimer = null;
    this.open();
  }
}
