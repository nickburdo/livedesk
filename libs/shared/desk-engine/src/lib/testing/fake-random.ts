import { Random } from '../ports/ports';

export class FakeRandom implements Random {
  private counter = 0;

  constructor(private readonly list: readonly number[] = [0.5]) {
    if (list.length === 0) {
      throw new Error('FakeRandom needs at least one value');
    }
  }

  public next(): number {
    return this.list[this.counter++ % this.list.length];
  }
}
