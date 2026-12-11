import { SessionRole } from '@livedesk/models';
import { SessionId } from '../emitter/engine-emitter';

export class SessionTable {
  private readonly sessions = new Map<SessionId, SessionRole | null>();

  public open(sessionId: SessionId): void {
    if (this.sessions.has(sessionId)) return; // already open: keep its role
    this.sessions.set(sessionId, null);
  }

  public close(sessionId: SessionId): void {
    this.sessions.delete(sessionId);
  }

  public setRole(sessionId: SessionId, role: SessionRole): void {
    if (!this.sessions.has(sessionId)) return; // rows are created only by open();
    this.sessions.set(sessionId, role);
  }

  public find(sessionId: SessionId): SessionRole | null | undefined {
    return this.sessions.get(sessionId);
  }

  public hasOperator(operatorId: string): boolean {
    return [...this.sessions.values()].some(
      (value) => value?.role === 'operator' && value.operatorId === operatorId,
    );
  }
}
