// Min and max of a random duration, in milliseconds
export interface DurationRange {
  readonly minMs: number;
  readonly maxMs: number;
}

export interface OperatorSeed {
  readonly id: string;
  readonly name: string;
}

export interface EngineConfig {
  // Operators that exist from the start
  readonly operators: readonly OperatorSeed[];
  // Pause between two generated tickets
  readonly ticketInterval: DurationRange;
  // How long a simulated operator works on a ticket before closing it
  readonly handlingTime: DurationRange;
  // Chance (0..1) that a simulated operator takes a break after closing a ticket
  readonly breakChance: number;
  // How long a break lasts
  readonly breakDuration: DurationRange;
  // How many closed tickets the engine keeps
  readonly closedTicketsLimit: number;
  // How long a human operator has to reconnect
  readonly disconnectGraceMs: number;
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  operators: [
    { id: 'op-1', name: 'Anna' },
    { id: 'op-2', name: 'Boris' },
    { id: 'op-3', name: 'Clara' },
    { id: 'op-4', name: 'Denis' },
    { id: 'op-5', name: 'Elena' },
    { id: 'op-6', name: 'Felix' },
  ],
  ticketInterval: { minMs: 3_000, maxMs: 8_000 },
  handlingTime: { minMs: 15_000, maxMs: 45_000 },
  breakChance: 0.2,
  breakDuration: { minMs: 20_000, maxMs: 60_000 },
  closedTicketsLimit: 200,
  disconnectGraceMs: 30_000,
};
