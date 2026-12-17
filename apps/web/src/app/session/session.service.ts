import { SessionRole } from '@livedesk/models';
import { Injectable, signal } from '@angular/core';

const SESSION_STORAGE_KEY = 'livedesk.session';

function readStoredRole(): SessionRole | null {
  const roleString = localStorage.getItem(SESSION_STORAGE_KEY);

  if (!roleString) return null;

  let role: unknown;
  try {
    role = JSON.parse(roleString);
  } catch {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
  const result = SessionRole.safeParse(role);

  if (!result.success) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }

  return result.data;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly currentRole = signal<SessionRole | null>(readStoredRole());
  readonly role = this.currentRole.asReadonly();

  signIn(role: SessionRole): void {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(role));
    this.currentRole.set(role);
  }
}
