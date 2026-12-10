import { SessionTable } from './session-table';

describe('SessionTable', () => {
  let sessionTable: SessionTable;

  beforeEach(() => {
    sessionTable = new SessionTable();
  });

  it('new session has no role', () => {
    sessionTable.open('s1');

    expect(sessionTable.find('s1')).toBeNull();
  });

  it('second `open` does not reset role', () => {
    sessionTable.open('s1');
    sessionTable.setRole('s1', { role: 'supervisor' });
    sessionTable.open('s1');

    expect(sessionTable.find('s1')).toEqual({ role: 'supervisor' });
  });

  it('`setRole` changes role', () => {
    sessionTable.open('s1');
    sessionTable.setRole('s1', { role: 'operator', operatorId: 'op-1' });
    sessionTable.setRole('s1', { role: 'supervisor' });

    expect(sessionTable.find('s1')).toEqual({ role: 'supervisor' });
  });

  it('`setRole` does not create session', () => {
    sessionTable.setRole('s1', { role: 'supervisor' });

    expect(sessionTable.find('s1')).toBeUndefined();
  });

  it('`close` removes session', () => {
    sessionTable.open('s1');
    sessionTable.close('s1');

    expect(sessionTable.find('s1')).toBeUndefined();
  });

  it('close for unknown session does not throw an error', () => {
    expect(() => sessionTable.close('s1')).not.toThrow();
  });
});
