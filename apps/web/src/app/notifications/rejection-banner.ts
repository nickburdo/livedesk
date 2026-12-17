import { Component, computed, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { NotificationActions, queueFeature } from '@livedesk/queue';
import { rejectionMessage } from './rejection-message';

@Component({
  selector: 'ld-rejection-banner',
  templateUrl: './rejection-banner.html',
  styleUrl: './rejection-banner.scss',
})
export class RejectionBanner {
  private readonly store = inject(Store);
  private readonly rejection = this.store.selectSignal(
    queueFeature.selectLastRejection,
  );
  protected readonly message = computed(() => {
    const rejection = this.rejection();
    return rejection ? rejectionMessage(rejection) : null;
  });

  protected dismiss(): void {
    this.store.dispatch(NotificationActions.rejectionDismissed());
  }
}
