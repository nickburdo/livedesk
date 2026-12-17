import { TestBed } from '@angular/core/testing';
import { OperatorStatus } from '@livedesk/models';
import { SettableStatus, StatusSwitch } from './status-switch';

describe('StatusSwitch', () => {
  async function prepare(status: OperatorStatus, disabled = false) {
    const fixture = TestBed.createComponent(StatusSwitch);
    fixture.componentRef.setInput('status', status);
    fixture.componentRef.setInput('disabled', disabled);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const emitted: SettableStatus[] = [];
    fixture.componentInstance.statusChange.subscribe((value) =>
      emitted.push(value),
    );
    const buttons = () => [...host.querySelectorAll('button')];
    const button = (label: string) => {
      const found = buttons().find((b) => b.textContent?.trim() === label);
      if (!found) throw new Error(`No button "${label}"`);
      return found;
    };

    return { host, emitted, button, buttons };
  }

  it('the current status is pressed', async () => {
    const { button } = await prepare('break');

    expect(button('On break').getAttribute('aria-pressed')).toBe('true');
    expect(button('Online').getAttribute('aria-pressed')).toBe('false');
  });

  it('choosing another status emits it', async () => {
    const { button, emitted } = await prepare('online');
    button('On break').click();

    expect(emitted).toEqual(['break']);
  });

  it('choosing the current status emits nothing', async () => {
    const { button, emitted } = await prepare('online');
    button('Online').click();

    expect(emitted).toEqual([]);
  });

  it("a busy operator can't change status", async () => {
    const { host, buttons } = await prepare('busy');

    expect(buttons().every((b) => b.disabled)).toBe(true);
    expect(host.textContent).toContain('Close your ticket to change status.');
  });

  it("a disabled switch can't be used", async () => {
    const { host, buttons } = await prepare('online', true);

    expect(buttons().every((b) => b.disabled)).toBe(true);
    expect(host.textContent).not.toContain('Close your ticket');
  });
});
