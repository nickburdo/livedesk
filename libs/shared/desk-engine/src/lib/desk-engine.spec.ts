import { DeskEngine } from './desk-engine';
import { DEFAULT_ENGINE_CONFIG, EngineConfig } from './engine-config';
import { Snapshot } from '@livedesk/models';
import { FakeTime } from './fake-time';
import { FakeRandom } from './fake-random';

describe('DeskEngine', () => {
  const CREATED_AT = 5000;

  function createEngine(config: EngineConfig = DEFAULT_ENGINE_CONFIG) {
    const time = new FakeTime();
    time.advance(CREATED_AT); // the clock moved before the engine was created
    const engine = new DeskEngine(
      { clock: time, random: new FakeRandom(), scheduler: time },
      config,
    );
    return { engine, time };
  }

  it('returns snapshot with all operators from config in order', () => {
    const snapshot = createEngine().engine.getSnapshot();
    const operators = snapshot.operators.map((operator) => ({
      id: operator.id,
      name: operator.name,
    }));
    expect(operators).toEqual(DEFAULT_ENGINE_CONFIG.operators);
  });

  it('returns a snapshot in which, for every operator, status is `online`, `currentTicketId` is null and `idleSince` is equal to `CREATED_AT`', () => {
    const snapshot = createEngine().engine.getSnapshot();
    snapshot.operators.forEach((operator) => {
      expect(operator.status).toBe('online');
      expect(operator.currentTicketId).toBeNull();
      expect(operator.idleSince).toBe(CREATED_AT);
    });
  });

  it('returns snapshot without tickets', () => {
    const snapshot = createEngine().engine.getSnapshot();
    expect(snapshot.tickets).toEqual([]);
  });

  it('returns snapshot with assignmentMode is equal `auto`', () => {
    const snapshot = createEngine().engine.getSnapshot();
    expect(snapshot.assignmentMode).toBe('auto');
  });

  it('returns snapshot with custom operators', () => {
    const operators = [
      { id: 'op-11', name: 'Joe' },
      { id: 'op-12', name: 'Alise' },
    ];
    const { engine } = createEngine({
      ...DEFAULT_ENGINE_CONFIG,
      operators,
    });
    const actualOperators = engine.getSnapshot().operators.map((operator) => ({
      id: operator.id,
      name: operator.name,
    }));

    expect(actualOperators).toEqual(operators);
  });

  it('the snapshot follows the Snapshot schema from the models', () => {
    const snapshot = createEngine().engine.getSnapshot();
    const result = Snapshot.safeParse(snapshot);
    expect(result.error).toBeUndefined();
  });

  it('`connect` and `disconnect` do not trigger events', () => {
    const engine = createEngine().engine;
    const listener = vi.fn();
    engine.subscribe(listener);

    engine.connect('session-1');
    engine.disconnect('session-1');

    expect(listener).not.toHaveBeenCalled();
  });

  it('duplicate `connect` and `disconnect` do not throw error and trigger events', () => {
    const engine = createEngine().engine;
    const listener = vi.fn();
    engine.subscribe(listener);

    engine.connect('session-1');
    expect(() => engine.connect('session-1')).not.toThrow();

    engine.disconnect('session-1');
    expect(() => engine.disconnect('session-1')).not.toThrow();
    expect(() => engine.disconnect('session-2')).not.toThrow();

    expect(listener).not.toHaveBeenCalled();
  });
});
