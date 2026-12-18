import { Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { SessionService } from '../session/session.service';
import { queueFeature } from '@livedesk/queue';
import { ConnectionIndicator } from '@livedesk/ui';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'ld-app-header',
  imports: [ConnectionIndicator, RouterLink],
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
})
export class AppHeader {
  private readonly store = inject(Store);
  private readonly role = inject(SessionService).role;
  private readonly operators = this.store.selectSignal(
    queueFeature.selectOperatorEntities,
  );

  protected readonly connectionState = this.store.selectSignal(
    queueFeature.selectConnectionState,
  );
  protected readonly who = computed(() => {
    const role = this.role();
    if (role === null) return '';
    if (role.role === 'supervisor') return 'Supervisor';
    return this.operators()[role.operatorId]?.name ?? role.operatorId;
  });
}
