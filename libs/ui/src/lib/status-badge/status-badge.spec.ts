import { OperatorStatus } from '@livedesk/models';
import { TestBed } from '@angular/core/testing';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  async function prepare(status: OperatorStatus) {
    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('status', status);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    return { host };
  }

  const STATUS_LABELS: { status: OperatorStatus; label: string }[] = [
    { status: 'online', label: 'Online' },
    { status: 'busy', label: 'Busy' },
    { status: 'break', label: 'On break' },
    { status: 'offline', label: 'Offline' },
  ];
  it.each(STATUS_LABELS)('$status shows $label', async ({ status, label }) => {
    const { host } = await prepare(status);

    expect(host.textContent.trim()).toBe(label);
    expect(host.getAttribute('data-status')).toBe(status);
  });
});
