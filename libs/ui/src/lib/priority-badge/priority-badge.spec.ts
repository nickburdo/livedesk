import { TestBed } from '@angular/core/testing';
import { TicketPriority } from '@livedesk/models';
import { PriorityBadge } from './priority-badge';

describe('PriorityBadge', () => {
  async function prepare(priority: TicketPriority) {
    const fixture = TestBed.createComponent(PriorityBadge);
    fixture.componentRef.setInput('priority', priority);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    return { host };
  }

  const PRIORITY_LABELS: { priority: TicketPriority; label: string }[] = [
    { priority: 'high', label: 'High' },
    { priority: 'normal', label: 'Normal' },
    { priority: 'low', label: 'Low' },
  ];
  it.each(PRIORITY_LABELS)(
    '$priority shows $label',
    async ({ priority, label }) => {
      const { host } = await prepare(priority);

      expect(host.textContent.trim()).toBe(label);
      expect(host.getAttribute('data-priority')).toBe(priority);
    },
  );
});
