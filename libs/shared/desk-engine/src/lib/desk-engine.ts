import { AssignmentMode, Operator, Snapshot, Ticket } from '@livedesk/models';
import { Clock, Random, Scheduler } from './ports';
import { DEFAULT_ENGINE_CONFIG, EngineConfig } from './engine-config';
import { EngineEmitter, EngineListener } from './engine-emitter';

export interface EnginePorts {
  readonly clock: Clock;
  readonly random: Random;
  readonly scheduler: Scheduler;
}

export class DeskEngine {
  private readonly tickets = new Map<string, Ticket>();
  private readonly operators = new Map<string, Operator>();
  private assignmentMode: AssignmentMode = 'auto';
  private readonly emitter = new EngineEmitter();

  constructor(
    private readonly ports: EnginePorts,
    private readonly config: EngineConfig = DEFAULT_ENGINE_CONFIG,
  ) {
    const now = ports.clock.now();
    for (const seed of config.operators) {
      this.operators.set(seed.id, {
        id: seed.id,
        name: seed.name,
        status: 'online',
        currentTicketId: null,
        idleSince: now,
      });
    }
  }

  public getSnapshot(): Snapshot {
    return {
      tickets: [...this.tickets.values()],
      operators: [...this.operators.values()],
      assignmentMode: this.assignmentMode,
    };
  }

  public subscribe(listener: EngineListener): () => void {
    return this.emitter.subscribe(listener);
  }
}
