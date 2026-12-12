import { FakeTime } from '../testing-kit/fake-time';
import { GracePeriod } from './grace-period';

describe('GracePeriod', () => {
  function prepare(withoutStart = false) {
    const time = new FakeTime();
    const onExpire = vi.fn<(operatorId: string) => void>();
    const gracePeriod = new GracePeriod(time, 30000, onExpire);

    if (!withoutStart) gracePeriod.start();

    return { gracePeriod, time, onExpire };
  }

  it('calls onExpire after disconnectGraceMs', () => {
    const { gracePeriod, time, onExpire } = prepare();
    gracePeriod.begin('op-1');
    time.advance(29999);

    expect(onExpire).not.toHaveBeenCalled();

    time.advance(1);

    expect(onExpire).toHaveBeenCalledExactlyOnceWith('op-1');
  });

  it('isRunning is true only while the grace period runs', () => {
    const { gracePeriod, time } = prepare();

    expect(gracePeriod.isRunning('op-1')).toBeFalsy();

    gracePeriod.begin('op-1');

    expect(gracePeriod.isRunning('op-1')).toBeTruthy();

    time.advance(30000);

    expect(gracePeriod.isRunning('op-1')).toBeFalsy();
  });

  it('cancel stops the grace period', () => {
    const { gracePeriod, time, onExpire } = prepare();
    gracePeriod.begin('op-1');
    gracePeriod.cancel('op-1');
    time.advance(60000);

    expect(onExpire).not.toHaveBeenCalled();
    expect(gracePeriod.isRunning('op-1')).toBeFalsy();
  });

  it('a second begin does not restart the timer', () => {
    const { gracePeriod, time, onExpire } = prepare();
    gracePeriod.begin('op-1');
    time.advance(10000);
    gracePeriod.begin('op-1');
    time.advance(20000);

    expect(onExpire).toHaveBeenCalledOnce();

    time.advance(10000);

    expect(onExpire).toHaveBeenCalledOnce();
  });

  it('begin before start does nothing', () => {
    const { gracePeriod, time, onExpire } = prepare(true);
    gracePeriod.begin('op-1');
    time.advance(60000);

    expect(onExpire).not.toHaveBeenCalled();
    expect(gracePeriod.isRunning('op-1')).toBeFalsy();
  });

  it('stop cancels all grace periods', () => {
    const { gracePeriod, time, onExpire } = prepare();
    gracePeriod.begin('op-1');
    gracePeriod.begin('op-2');
    gracePeriod.stop();
    time.advance(60000);

    expect(onExpire).not.toHaveBeenCalled();
    expect(gracePeriod.isRunning('op-1')).toBeFalsy();
    expect(gracePeriod.isRunning('op-2')).toBeFalsy();
  });
});
