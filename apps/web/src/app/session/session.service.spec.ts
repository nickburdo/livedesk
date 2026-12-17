import { SessionRole } from '@livedesk/models';
import { TestBed } from '@angular/core/testing';
import { SessionService } from './session.service';

describe('Session Service', () => {
  const KEY = 'livedesk.session';
  const OPERATOR_ROLE: SessionRole = { role: 'operator', operatorId: 'op-1' };

  beforeEach(() => {
    localStorage.clear();
  });

  it('starts without a role when nothing is stored', () => {
    const service = TestBed.inject(SessionService);

    expect(service.role()).toBeNull();
  });

  it('signIn sets the role and stores it', () => {
    const service = TestBed.inject(SessionService);
    service.signIn(OPERATOR_ROLE);

    expect(service.role()).toEqual(OPERATOR_ROLE);
    expect(localStorage.getItem(KEY)).toBe(JSON.stringify(OPERATOR_ROLE));
  });

  it('a stored role is restored on start', () => {
    localStorage.setItem(KEY, JSON.stringify(OPERATOR_ROLE));
    const service = TestBed.inject(SessionService);

    expect(service.role()).toEqual(OPERATOR_ROLE);
  });

  const STORED_TABLE = [
    { name: 'not JSON', stored: '{oops' },
    { name: 'wrong shape', stored: JSON.stringify({ role: 'operator' }) },
  ];
  it.each(STORED_TABLE)('$name: the record is removed', ({ stored }) => {
    localStorage.setItem(KEY, stored);
    const service = TestBed.inject(SessionService);

    expect(service.role()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
