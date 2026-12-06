export type TimerId = number;

export interface Clock {
  now: () => number;
}

export interface Random {
  next: () => number;
}

export interface Scheduler {
  schedule: (callback: () => void, delayMs: number) => TimerId;
  cancel: (id: TimerId) => void;
}
