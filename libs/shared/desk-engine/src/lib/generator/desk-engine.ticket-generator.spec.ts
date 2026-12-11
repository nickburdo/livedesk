import { getEvents, startAndConnect } from '../testing-kit/engine-test-kit';
import { Ticket } from '@livedesk/models';
import { DEFAULT_ENGINE_CONFIG } from '../engine-config';

describe('DeskEngine TicketGenerator', () => {
  it('does not generate tickets without start', () => {
    const { engine, time, listener } = startAndConnect('s1');
    time.advance(10_000);
    const snapshot = engine.getSnapshot();

    expect(getEvents(listener, 'ticket.created')).toHaveLength(0);
    expect(snapshot.tickets).toEqual([]);
  });

  it('the first ticket appears after exactly one interval', () => {
    const { engine, listener, time } = startAndConnect('s1', [0]);
    engine.start();
    time.advance(2999);

    expect(getEvents(listener, 'ticket.created')).toHaveLength(0);

    time.advance(1);
    const created = getEvents(listener, 'ticket.created');
    const newTicket = created[0].event.data;

    expect(created).toHaveLength(1);
    expect(created[0].recipient).toEqual({ kind: 'all' });
    expect(newTicket.id).toBe('t-1');
    expect(newTicket.status).toBe('waiting');
    expect(newTicket.createdAt).toBe(time.now());
    expect(newTicket.assignedOperatorId).toBeNull();
    expect(newTicket.assignedAt).toBeNull();
    expect(newTicket.closedAt).toBeNull();

    const result = Ticket.safeParse(newTicket);

    expect(result.error).toBeUndefined();
  });

  it('tickets are created one after another', () => {
    const { engine, listener, time } = startAndConnect('s1', [0]);
    engine.start();
    time.advance(9000);
    const snapshot = engine.getSnapshot();
    const ticketIds = snapshot.tickets.map((ticket) => ticket.id);

    expect(getEvents(listener, 'ticket.created')).toHaveLength(3);
    expect(ticketIds).toEqual(['t-1', 't-2', 't-3']);
  });

  it('a random number selects a value', () => {
    const { engine, listener, time } = startAndConnect('s1', [0.99]);
    engine.start();
    time.advance(7950);
    const snapshot = engine.getSnapshot();
    const newTicket = snapshot.tickets[0];

    expect(getEvents(listener, 'ticket.created')).toHaveLength(1);
    expect(newTicket.channel).toBe('chat');
    expect(newTicket.priority).toBe('high');
    expect(newTicket.customerName).toBe(
      [...DEFAULT_ENGINE_CONFIG.customerNames].pop(),
    );
  });

  it('repeat `start()` does not start a second generator', () => {
    const { engine, listener, time } = startAndConnect('s1', [0]);
    engine.start();
    engine.start();
    time.advance(3000);

    expect(getEvents(listener, 'ticket.created')).toHaveLength(1);
  });

  it('after stop the generator does not generate tickets', () => {
    const { engine, listener, time } = startAndConnect('s1', [0]);
    engine.start();
    time.advance(3_000);
    engine.stop();
    time.advance(10_000);

    expect(getEvents(listener, 'ticket.created')).toHaveLength(1);
  });

  it('after stop, the start starts the generator', () => {
    const { engine, listener, time } = startAndConnect('s1', [0]);
    engine.start();
    engine.stop();
    engine.start();
    time.advance(3000);

    expect(getEvents(listener, 'ticket.created')).toHaveLength(1);
  });

  it('stop() from a listener stops the generator', () => {
    const { engine, listener, time } = startAndConnect('s1', [0]);
    engine.subscribe((output) => {
      if (output.event.event === 'ticket.created') engine.stop();
    });
    engine.start();
    time.advance(10000);

    expect(getEvents(listener, 'ticket.created')).toHaveLength(1);
  });

  it('a throwing listener does not stop the generator', () => {
    const { engine, listener, time } = startAndConnect('s1', [0]);
    engine.subscribe((output) => {
      if (
        output.event.event === 'ticket.created' &&
        output.event.data.id === 't-1'
      )
        throw new Error('Some error');
    });
    engine.start();

    expect(() => time.advance(3000)).toThrow();

    time.advance(3000);

    expect(getEvents(listener, 'ticket.created')).toMatchObject([
      { event: { data: { id: 't-1' } } },
      { event: { data: { id: 't-2' } } },
    ]);
  });
});
