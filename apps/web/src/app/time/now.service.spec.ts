import { FakeRandom, FakeTime } from '@livedesk/desk-engine/testing';
import { TestBed } from '@angular/core/testing';
import { ENGINE_PORTS } from '@livedesk/realtime';
import { NowService } from './now.service';

describe('Now service', () => {
  function prepare() {
    const time = new FakeTime();
    time.advance(5000);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ENGINE_PORTS,
          useValue: { clock: time, random: new FakeRandom(), scheduler: time },
        },
      ],
    });
    const service = TestBed.inject(NowService);

    return { time, service };
  }

  it('starts with the current time', () => {
    const { service } = prepare();

    expect(service.now()).toBe(5000);
  });

  it('ticks once a second', () => {
    const { time, service } = prepare();
    time.advance(999);

    expect(service.now()).toBe(5000);

    time.advance(1);

    expect(service.now()).toBe(6000);
  });

  it('keeps ticking', () => {
    const { time, service } = prepare();
    time.advance(3000);

    expect(service.now()).toBe(8000);
  });

  it('stops when destroyed', () => {
    const { time, service } = prepare();
    time.advance(1000);
    TestBed.resetTestingModule();
    time.advance(5000);

    expect(service.now()).toBe(6000);
  });
});
