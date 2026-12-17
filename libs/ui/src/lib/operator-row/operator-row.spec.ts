import { TestBed } from '@angular/core/testing';
import { Operator, Ticket } from '@livedesk/models';
import { makeOperator, makeTicket } from '@livedesk/models/testing';
import { OperatorRow } from './operator-row';

describe('OperatorRow', () => {
  async function prepare(operator: Operator, ticket: Ticket | null) {
    const fixture = TestBed.createComponent(OperatorRow);
    fixture.componentRef.setInput('operator', operator);
    fixture.componentRef.setInput('ticket', ticket);
    await fixture.whenStable();

    return fixture.nativeElement as HTMLElement;
  }

  it('shows the name, status and current ticket', async () => {
    const host = await prepare(
      makeOperator({ id: 'op-1', name: 'Bob', status: 'busy' }),
      makeTicket({ id: 't-1', customerName: 'Ada' }),
    );

    expect(host.textContent).toContain('Bob');
    expect(host.textContent).toContain('Busy');
    expect(host.textContent).toContain('Ada');
  });

  it('without a ticket shows a dash', async () => {
    const host = await prepare(makeOperator({ id: 'op-1' }), null);

    expect(host.textContent).toContain('—');
  });
});
