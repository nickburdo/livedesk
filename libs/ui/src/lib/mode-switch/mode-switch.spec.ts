import { TestBed } from '@angular/core/testing';
import { AssignmentMode } from '@livedesk/models';
import { ModeSwitch } from './mode-switch';

describe('ModeSwitch', () => {
  async function prepare(mode: AssignmentMode, disabled = false) {
    const fixture = TestBed.createComponent(ModeSwitch);
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput('disabled', disabled);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const emitted: AssignmentMode[] = [];
    fixture.componentInstance.modeChange.subscribe((value) =>
      emitted.push(value),
    );
    const buttons = () => [...host.querySelectorAll('button')];
    const button = (label: string) => {
      const found = buttons().find((b) => b.textContent?.trim() === label);
      if (!found) throw new Error(`No button "${label}"`);
      return found;
    };

    return { emitted, button, buttons };
  }

  it('the current mode is pressed', async () => {
    const { button } = await prepare('auto');

    expect(button('Auto').getAttribute('aria-pressed')).toBe('true');
    expect(button('Manual').getAttribute('aria-pressed')).toBe('false');
  });

  it('choosing the other mode emits it', async () => {
    const { button, emitted } = await prepare('auto');
    button('Manual').click();

    expect(emitted).toEqual(['manual']);
  });

  it('choosing the current mode emits nothing', async () => {
    const { button, emitted } = await prepare('auto');
    button('Auto').click();

    expect(emitted).toEqual([]);
  });

  it("a disabled switch can't be used", async () => {
    const { buttons } = await prepare('auto', true);

    expect(buttons().every((b) => b.disabled)).toBe(true);
  });
});
