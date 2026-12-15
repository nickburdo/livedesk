import { ClientCommand, ServerEvent } from '@livedesk/models';
import { MockInstance } from 'vitest';
import { FakeRandom, FakeTime } from '@livedesk/desk-engine/testing';
import { TestBed } from '@angular/core/testing';
import { DemoTransport } from './demo-transport';
import { ENGINE_PORTS } from './realtime-tokens';

describe('DemoTransport', () => {
  const SNAPSHOT_REQUEST: ClientCommand = {
    event: 'snapshot.request',
    data: null,
  };
  let warn: MockInstance;

  function prepare(random: number[] = [0.5]) {
    const time = new FakeTime();
    TestBed.configureTestingModule({
      providers: [
        DemoTransport,
        {
          provide: ENGINE_PORTS,
          useValue: {
            clock: time,
            random: new FakeRandom(random),
            scheduler: time,
          },
        },
      ],
    });
    const transport = TestBed.inject(DemoTransport);
    const received: ServerEvent[] = [];
    transport.events$.subscribe((event: ServerEvent) => received.push(event));

    return { transport, time, received };
  }

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts offline', () => {
    const { transport } = prepare();

    expect(transport.state()).toBe('offline');
  });

  it('connect becomes connected', () => {
    const { transport } = prepare();
    transport.connect();

    expect(transport.state()).toBe('connected');
  });

  it('an event arrives after the delay', () => {
    const { transport, time, received } = prepare();
    transport.connect();
    transport.send(SNAPSHOT_REQUEST);
    time.advance(99);

    expect(received).toHaveLength(0);

    time.advance(1);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ event: 'snapshot' });
  });

  it('a later event never overtakes an earlier one', () => {
    const { transport, time, received } = prepare([0.1, 0.9]);
    transport.connect();
    transport.send(SNAPSHOT_REQUEST);
    transport.send(SNAPSHOT_REQUEST);
    time.advance(139);

    expect(received).toHaveLength(0);

    time.advance(1);

    expect(received).toHaveLength(2);
  });

  it('connect does nothing when already connected', () => {
    const { transport, time, received } = prepare();
    transport.connect();
    transport.connect();
    transport.send(SNAPSHOT_REQUEST);
    time.advance(100);

    expect(received).toHaveLength(1);
  });

  it('disconnect drops undelivered events and goes offline', () => {
    const { transport, time, received } = prepare();
    transport.connect();
    transport.send(SNAPSHOT_REQUEST);
    transport.disconnect();
    time.advance(1000);

    expect(received).toHaveLength(0);
    expect(transport.state()).toBe('offline');
  });

  it('send without a connection is dropped with a warning', () => {
    const { transport, time, received } = prepare();
    transport.send(SNAPSHOT_REQUEST);
    time.advance(1000);

    expect(received).toHaveLength(0);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('a reconnect does not duplicate events', () => {
    const { transport, time, received } = prepare();
    transport.connect();
    transport.disconnect();
    transport.connect();
    transport.send(SNAPSHOT_REQUEST);
    time.advance(100);

    expect(received).toHaveLength(1);
  });

  it('disconnect stops the engine', () => {
    const { transport, time, received } = prepare();
    transport.connect();
    transport.disconnect();
    time.advance(10000);
    transport.connect();
    transport.send(SNAPSHOT_REQUEST);
    time.advance(100);

    expect(received[0]).toMatchObject({
      event: 'snapshot',
      data: { tickets: [] },
    });
  });

  it('destroying the injector stops the engine', () => {
    const { transport, time, received } = prepare();
    transport.connect();
    TestBed.resetTestingModule();
    time.advance(10000);

    expect(received).toHaveLength(0);
  });
});
