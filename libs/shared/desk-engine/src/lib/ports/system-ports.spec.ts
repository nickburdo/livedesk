import { SystemScheduler } from './system-ports';

describe('SystemScheduler', () => {
  let scheduler: SystemScheduler;

  beforeEach(() => {
    vi.useFakeTimers();
    scheduler = new SystemScheduler();
  });
  afterEach(() => vi.useRealTimers());

  it('a timer fires after defined time', () => {
    const callback = vi.fn();
    scheduler.schedule(callback, 1000);

    vi.advanceTimersByTime(999);
    expect(callback).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalled();
  });

  it('a canceled timer does not fire', () => {
    const callback = vi.fn();
    const scheduleId = scheduler.schedule(callback, 1000);
    vi.advanceTimersByTime(500);
    scheduler.cancel(scheduleId);
    vi.advanceTimersByTime(1000);

    expect(callback).not.toHaveBeenCalled();
  });
});
