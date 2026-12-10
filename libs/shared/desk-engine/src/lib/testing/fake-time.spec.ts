import { FakeTime } from './fake-time';

describe('FakeTime', () => {
  let fakeTime: FakeTime;

  beforeEach(() => {
    fakeTime = new FakeTime();
  });

  it('clock starts with 0', () => {
    expect(fakeTime.now()).toBe(0);
  });

  it('advance method shifts clock', () => {
    const shift = 100;
    fakeTime.advance(shift);
    expect(fakeTime.now()).toBe(shift);
  });

  it('the timer does not trigger until its time has arrived', () => {
    const callback = vi.fn();
    fakeTime.schedule(callback, 1000);
    fakeTime.advance(500);
    expect(callback).not.toHaveBeenCalled();
  });

  it('the timer triggers when its time has arrived', () => {
    const shift = 1000;
    const callback = vi.fn();
    fakeTime.schedule(callback, shift);
    fakeTime.advance(shift);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('timers fire in order of due time, not scheduling order', () => {
    const calls: string[] = [];

    // scheduled first, fires later
    fakeTime.schedule(() => calls.push('a'), 2000);
    // scheduled second, fires earlier
    fakeTime.schedule(() => calls.push('b'), 1000);
    fakeTime.advance(3000);

    expect(calls).toEqual(['b', 'a']);
  });

  it('timers with same due time fire in scheduling order', () => {
    const calls: string[] = [];

    // scheduled first, fires first
    fakeTime.schedule(() => calls.push('a'), 1000);
    // scheduled second, fires second
    fakeTime.schedule(() => calls.push('b'), 1000);
    fakeTime.advance(2000);

    expect(calls).toEqual(['a', 'b']);
  });

  it('now() inside a timer returns its due time, not the end of advance', () => {
    let timeInside: number | undefined;

    fakeTime.schedule(() => {
      timeInside = fakeTime.now();
    }, 1000);
    fakeTime.advance(3000);

    expect(timeInside).toBe(1000);
  });

  it('canceled timer does not fire', () => {
    const callback = vi.fn();
    const timer = fakeTime.schedule(callback, 1000);
    fakeTime.advance(500);
    fakeTime.cancel(timer);
    fakeTime.advance(500);
    expect(callback).not.toHaveBeenCalled();
  });

  it('fired timer does not fire twice', () => {
    const callback = vi.fn();
    fakeTime.schedule(callback, 1000);
    fakeTime.advance(1000);
    fakeTime.advance(1000);
    expect(callback).toHaveBeenCalledOnce();
  });

  it('a timer scheduled inside another timer fires in the same advance', () => {
    const callback = vi.fn();
    fakeTime.schedule(() => {
      fakeTime.schedule(callback, 500);
    }, 1000);
    fakeTime.advance(2000);
    expect(callback).toHaveBeenCalledOnce();
  });
});
