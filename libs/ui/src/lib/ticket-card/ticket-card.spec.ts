import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Ticket } from '@livedesk/models';
import { makeTicket } from '@livedesk/models/testing';
import { TicketCard } from './ticket-card';

@Component({
  imports: [TicketCard],
  template: `<ld-ticket-card [ticket]="ticket" [elapsedMs]="0"
    ><button>Act</button></ld-ticket-card
  >`,
})
class Host {
  ticket = makeTicket({ id: 't-1' });
}

describe('TicketCard', () => {
  async function prepare(ticket: Ticket, elapsedMs: number, overdue = false) {
    const fixture = TestBed.createComponent(TicketCard);
    fixture.componentRef.setInput('ticket', ticket);
    fixture.componentRef.setInput('elapsedMs', elapsedMs);
    fixture.componentRef.setInput('overdue', overdue);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const fuse = () => host.querySelector<HTMLElement>('.fuse');

    return { host, fuse };
  }

  it('shows the customer, channel, priority and waiting time', async () => {
    const { host } = await prepare(
      makeTicket({
        id: 't-1',
        customerName: 'Ada',
        channel: 'call',
        priority: 'high',
      }),
      65_000,
    );

    expect(host.textContent).toContain('Ada');
    expect(host.textContent).toContain('Call');
    expect(host.textContent).toContain('High');
    expect(host.textContent).toContain('Waiting 1:05');
  });

  it('a ticket in progress shows time in work and no fuse', async () => {
    const { host, fuse } = await prepare(
      makeTicket({ id: 't-1', status: 'in_progress' }),
      30_000,
    );

    expect(host.textContent).toContain('In progress 0:30');
    expect(fuse()).toBeNull();
  });

  it('the fuse shows the share of the SLA threshold', async () => {
    const { fuse } = await prepare(
      makeTicket({ id: 't-1', priority: 'normal' }),
      30_000,
    );

    expect(fuse()?.style.getPropertyValue('--fuse')).toBe('0.5');
  });

  const WARN_TABLE = [
    { elapsedMs: 44_999, warn: false },
    { elapsedMs: 45_000, warn: true },
  ];
  it.each(WARN_TABLE)(
    '$elapsedMs ms: warn is $warn',
    async ({ elapsedMs, warn }) => {
      const { fuse } = await prepare(
        makeTicket({ id: 't-1', priority: 'normal' }),
        elapsedMs,
      );

      expect(fuse()?.classList.contains('warn')).toBe(warn);
    },
  );

  it('the fuse stops at full', async () => {
    const { fuse } = await prepare(
      makeTicket({ id: 't-1', priority: 'normal' }),
      120_000,
    );

    expect(fuse()?.style.getPropertyValue('--fuse')).toBe('1');
  });

  it('an overdue ticket is highlighted', async () => {
    const { host } = await prepare(makeTicket({ id: 't-1' }), 0, true);

    expect(host.querySelector('.card')?.classList.contains('overdue')).toBe(
      true,
    );
  });

  it('a ticket on time is not highlighted', async () => {
    const { host } = await prepare(makeTicket({ id: 't-1' }), 0, false);

    expect(host.querySelector('.card')?.classList.contains('overdue')).toBe(
      false,
    );
  });

  it('actions go inside the card', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('.actions button')?.textContent).toBe('Act');
  });
});
