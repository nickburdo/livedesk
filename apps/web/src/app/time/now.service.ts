import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { ENGINE_PORTS } from '@livedesk/realtime';
import { TimerId } from '@livedesk/desk-engine';

const TICK_MS = 1000;

@Injectable({ providedIn: 'root' })
export class NowService {
  private readonly ports = inject(ENGINE_PORTS);
  private readonly current = signal(this.ports.clock.now());
  private timerId: TimerId | null = null;
  readonly now = this.current.asReadonly();

  constructor() {
    this.timerId = this.ports.scheduler.schedule(() => {
      this.tick();
    }, TICK_MS);
    inject(DestroyRef).onDestroy(() => {
      if (this.timerId !== null) {
        this.ports.scheduler.cancel(this.timerId);
      }
    });
  }

  private tick(): void {
    this.current.set(this.ports.clock.now());
    this.timerId = this.ports.scheduler.schedule(() => {
      this.tick();
    }, TICK_MS);
  }
}
