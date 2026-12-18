import { Component, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { SessionService } from '../session/session.service';
import { Router } from '@angular/router';
import { queueFeature } from '@livedesk/queue';
import { SessionRole } from '@livedesk/models';
import { ConnectionIndicator, StatusBadge } from '@livedesk/ui';

@Component({
  selector: 'ld-login-page',
  imports: [StatusBadge, ConnectionIndicator],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  private readonly store = inject(Store);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected readonly operators = this.store.selectSignal(
    queueFeature.selectAllOperators,
  );
  protected readonly synced = this.store.selectSignal(
    queueFeature.selectSynced,
  );
  protected readonly connectionState = this.store.selectSignal(
    queueFeature.selectConnectionState,
  );

  protected signInAsSupervisor(): void {
    this.signIn({ role: 'supervisor' });
  }

  protected signInAsOperator(operatorId: string): void {
    this.signIn({ role: 'operator', operatorId });
  }

  private signIn(role: SessionRole): void {
    this.session.signIn(role);
    void this.router.navigateByUrl('/queue');
  }
}
