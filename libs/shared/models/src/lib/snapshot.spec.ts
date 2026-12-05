import { Snapshot } from './snapshot';

describe('Snapshot', () => {
  it('accepts an empty snapshot', () => {
    const testSnapshot = { tickets: [], operators: [], assignmentMode: 'auto' };
    expect(Snapshot.parse(testSnapshot)).toEqual(testSnapshot);
  });
});
