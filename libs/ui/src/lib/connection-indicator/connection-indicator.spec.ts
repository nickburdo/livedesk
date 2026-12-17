import { TestBed } from '@angular/core/testing';
import { ConnectionIndicator } from './connection-indicator';
import { ConnectionState } from '@livedesk/models';

describe('ConnectionIndicator', () => {
  async function prepare(state: ConnectionState) {
    const fixture = TestBed.createComponent(ConnectionIndicator);
    fixture.componentRef.setInput('state', state);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const lamp = () => host.querySelector('.lamp');

    return { fixture, host, lamp };
  }

  const STATES: { state: ConnectionState; label: string }[] = [
    { state: 'connected', label: 'Connected' },
    { state: 'reconnecting', label: 'Reconnecting…' },
    { state: 'offline', label: 'Offline' },
  ];
  it.each(STATES)('$state shows $label', async ({ state, label }) => {
    const { host, lamp } = await prepare(state);

    expect(host.textContent).toContain(label);
    expect(lamp()?.getAttribute('data-state')).toBe(state);
  });

  it('follows state changes', async () => {
    const { fixture, host } = await prepare('connected');
    fixture.componentRef.setInput('state', 'offline');
    await fixture.whenStable();

    expect(host.textContent).toContain('Offline');
  });

  it('is announced to screen readers', async () => {
    const { host } = await prepare('connected');

    expect(host.getAttribute('role')).toBe('status');
  });
});
