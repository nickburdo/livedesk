import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { DeskEngine, SessionId } from '@livedesk/desk-engine';
import { Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { parseClientCommand } from '@livedesk/models';

interface ClientSocket {
  readonly readyState: number; // OPEN = 1
  send(data: string): void;
}

@WebSocketGateway({ path: '/ws' })
export class DeskGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly sockets = new Map<SessionId, ClientSocket>();
  private readonly sessionIds = new Map<ClientSocket, SessionId>();
  private readonly logger = new Logger(DeskGateway.name);

  constructor(private readonly engine: DeskEngine) {}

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
  ) {
    const sessionId = this.sessionIds.get(socket);

    if (!sessionId) return;

    const result = parseClientCommand(data);
    if (!result.success) {
      this.logger.warn(`SessionId: ${sessionId}. ZOD error: ${result.error}`);
      return;
    }
    this.engine.handleCommand(sessionId, result.data);
  }
}
