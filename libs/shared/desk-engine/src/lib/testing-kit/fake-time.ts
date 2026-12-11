import { Clock, Scheduler, TimerId } from '../ports/ports';

interface Alarm {
  id: TimerId;
  dueAt: number;
  callback: () => void;
}

export class FakeTime implements Clock, Scheduler {
  private currentTime = 0;
  private nextId = 1;
  private alarmsList: Alarm[] = [];

  public now(): number {
    return this.currentTime;
  }

  public schedule(callback: () => void, delayMs: number): TimerId {
    const id = this.nextId++;
    this.alarmsList.push({
      id,
      dueAt: this.currentTime + delayMs,
      callback,
    });

    return id;
  }

  public cancel(id: TimerId): void {
    this.alarmsList = this.alarmsList.filter((alarm) => alarm.id !== id);
  }

  public advance(ms: number): void {
    const endTime = this.currentTime + ms;
    while (true) {
      const nextDue = this.findNextDue(endTime);
      if (!nextDue) break;
      this.cancel(nextDue.id);
      this.currentTime = nextDue.dueAt;
      nextDue.callback();
    }
    this.currentTime = endTime;
  }

  private findNextDue(endTime: number): Alarm | undefined {
    let next: Alarm | undefined;
    for (const alarm of this.alarmsList) {
      if (alarm.dueAt > endTime) continue; // fires later than the window
      if (next === undefined || alarm.dueAt < next.dueAt) {
        // earlier than the best so far
        next = alarm;
      }
    }
    return next;
  }
}
