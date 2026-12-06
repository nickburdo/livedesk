import { Clock, Random, Scheduler, TimerId } from './ports';

export const systemClock: Clock = { now: () => Date.now() };

export const systemRandom: Random = { next: () => Math.random() };

export class SystemScheduler implements Scheduler {
  private nextId = 1;
  private readonly timers = new Map<TimerId, ReturnType<typeof setTimeout>>();

  public schedule(callback: () => void, delayMs: number): TimerId {
    const id = this.nextId++;
    const handle = setTimeout(() => {
      this.timers.delete(id); // fired: forget it
      callback();
    }, delayMs);
    this.timers.set(id, handle);
    return id;
  }

  public cancel(id: TimerId): void {
    const handle = this.timers.get(id);
    if (handle === undefined) return; // unknown or already fired
    clearTimeout(handle);
    this.timers.delete(id);
  }
}
