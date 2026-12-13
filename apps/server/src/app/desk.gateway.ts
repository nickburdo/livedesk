import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { DeskEngine, EngineEvent, SessionId } from '@livedesk/desk-engine';
import { Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { parseClientCommand, ServerEvent } from '@livedesk/models';

interface ClientSocket {
  readonly readyState: number; // OPEN = 1
  send(data: string): void;
}

const OPEN = 1; // value of readyState for opened connection

@WebSocketGateway({ path: '/ws' })
export class DeskGateway
  implements
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnModuleInit,
    OnApplicationShutdown
{
  private readonly sockets = new Map<SessionId, ClientSocket>();
  private readonly sessionIds = new Map<ClientSocket, SessionId>();
  private readonly logger = new Logger(DeskGateway.name);
  private unsubscribe: (() => void) | null = null;

  constructor(private readonly engine: DeskEngine) {}

  onModuleInit() {
    this.unsubscribe = this.engine.subscribe((event) => this.deliver(event));
    this.engine.start();
  }

  onApplicationShutdown() {
    this.engine.stop();
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  handleConnection(socket: ClientSocket) {
    const sessionId = randomUUID();
    this.sockets.set(sessionId, socket);
    this.sessionIds.set(socket, sessionId);
    this.engine.connect(sessionId);
  }

  handleDisconnect(socket: ClientSocket) {
    const sessionId = this.sessionIds.get(socket);

    if (!sessionId) return;

    this.sessionIds.delete(socket);
    this.sockets.delete(sessionId);
    this.engine.disconnect(sessionId);
  }

  @SubscribeMessage('client.message')
  handleMessage(
    @ConnectedSocket() socket: ClientSocket,
    @MessageBody() data: unknown,
  ): void {
    const sessionId = this.sessionIds.get(socket);

    if (!sessionId) return;

    const result = parseClientCommand(data);
    if (!result.success) {
      this.logger.warn(`SessionId: ${sessionId}. ZOD error: ${result.error}`);
      return;
    }
    this.engine.handleCommand(sessionId, result.data);
  }

  private send(socket: ClientSocket, message: ServerEvent): void {
    if (socket.readyState !== OPEN) return;

    try {
      socket.send(JSON.stringify(message));
    } catch (error) {
      this.logger.error(`Failed to send ${message.event}: ${error}`);
    }
  }

  private deliver(event: EngineEvent): void {
    switch (event.recipient.kind) {
      case 'all':
        [...this.sockets.values()].forEach((socket: ClientSocket) => {
          this.send(socket, event.event);
        });
        break;
      case 'session':
        {
          const socket = this.sockets.get(event.recipient.sessionId);
          if (!socket) return;
          this.send(socket, event.event);
        }
        break;
      default: {
        const unexpected: never = event.recipient;
        throw new Error(`Unknown recipient: ${JSON.stringify(unexpected)}`);
      }
    }
  }
}
