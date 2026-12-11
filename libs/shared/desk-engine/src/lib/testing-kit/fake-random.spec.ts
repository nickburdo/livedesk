import { FakeRandom } from './fake-random';

describe('FakeRandom', () => {
  it('outputs numbers one by one, and starts over after the last one', () => {
    const fakeRandom = new FakeRandom([0.1, 0.2, 0.3]);
    expect(fakeRandom.next()).toBe(0.1);
    expect(fakeRandom.next()).toBe(0.2);
    expect(fakeRandom.next()).toBe(0.3);
    expect(fakeRandom.next()).toBe(0.1);
  });

  it('returns 0.5 if there is no argument', () => {
    const fakeRandom = new FakeRandom();
    expect(fakeRandom.next()).toBe(0.5);
  });

  it('throws an error if there is empty array', () => {
    expect(() => new FakeRandom([])).toThrow();
  });
});
